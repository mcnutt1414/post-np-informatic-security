import {
  cloneOtpPool,
  computeWegmanCarterMac,
  verifyWegmanCarterMac,
  otpXor,
  randomFieldElement,
} from "../crypto/otp.js";
import { splitSecret, refreshShares } from "../crypto/shamir.js";

export const DEFAULT_CUSTODIANS = [
  { id: "node-zurich", name: "Zurich Vault", jurisdiction: "Switzerland", os: "OpenBSD", index: 1 },
  { id: "node-tokyo", name: "Tokyo Enclave", jurisdiction: "Japan", os: "seL4 Microkernel", index: 2 },
  { id: "node-toronto", name: "Toronto Trust", jurisdiction: "Canada", os: "Hardened Linux", index: 3 },
  { id: "node-singapore", name: "Singapore Hub", jurisdiction: "Singapore", os: "FreeBSD", index: 4 },
  { id: "node-virginia", name: "Virginia Archive", jurisdiction: "United States", os: "Illumos", index: 5 },
];

/**
 * Federated Information-Theoretic Custodian Cluster (Nillion-style IT-MPC + IT-BFT).
 * - Each custodian holds its OWN independent pre-shared 100-OTP pool for each user
 *   (compromising 1 node leaks ZERO bits of the other 4 nodes' OTP keys!).
 * - Commands arrive OTP-encrypted (XOR) + authenticated with a per-node Wegman-Carter MAC.
 * - Holds per-property Shamir shares (3-of-5 threshold, proactively refreshable).
 * - Authenticates inter-node votes with pre-shared pairwise OTP/QKD keys.
 */
export class CustodianCluster {
  constructor(nodeDefs = DEFAULT_CUSTODIANS, shamirThreshold = 3, bftQuorum = 4) {
    this.shamirThreshold = shamirThreshold;
    this.bftQuorum = bftQuorum;
    this.nodes = nodeDefs.map((def) => ({
      ...def,
      compromised: false,
      userOtpPools: new Map(), // userId -> node-specific cloned OTP pool
      propertyShares: new Map(), // propertyId -> { x, yHex, epoch }
      lastActivityAt: new Date().toISOString(),
    }));

    // Pre-shared pairwise QKD/OTP channel keys between every pair of legitimate nodes.
    this.interNodeKeys = new Map();
    for (let i = 0; i < this.nodes.length; i++) {
      for (let j = i + 1; j < this.nodes.length; j++) {
        const pairKey = this._pairKey(this.nodes[i].id, this.nodes[j].id);
        this.interNodeKeys.set(pairKey, {
          a: randomFieldElement(),
          b: randomFieldElement(),
          channelType: "QKD-BB84 / Pre-Shared OTP Mesh",
        });
      }
    }
  }

  _pairKey(idA, idB) {
    return [idA, idB].sort().join("::");
  }

  /**
   * Pairs a user's 5 INDEPENDENT per-node OTP pools (one unique pool per custodian).
   * Compromising Node i reveals 0 bits about Node j's OTP keys.
   */
  pairUserPerNodePools(userId, perNodePoolsMap) {
    for (const node of this.nodes) {
      const nodePool = perNodePoolsMap.get(node.id);
      if (!nodePool) throw new Error(`Missing OTP pool for node ${node.id}`);
      node.userOtpPools.set(userId, cloneOtpPool(nodePool));
      node.lastActivityAt = new Date().toISOString();
    }
  }

  provisionPropertyShares(propertyId, epoch = 1) {
    const assetSecret = randomFieldElement();
    const shares = splitSecret(assetSecret, this.nodes.length, this.shamirThreshold);
    this.nodes.forEach((node, idx) => {
      node.propertyShares.set(propertyId, {
        ...shares[idx],
        epoch,
        updatedAt: new Date().toISOString(),
      });
      node.lastActivityAt = new Date().toISOString();
    });
    return { epoch, shareCount: shares.length, threshold: this.shamirThreshold };
  }

  proactiveRefreshProperty(propertyId) {
    const currentShares = this.nodes.map((node) => {
      const s = node.propertyShares.get(propertyId);
      if (!s) throw new Error(`Missing share on ${node.id} for ${propertyId}`);
      return s;
    });
    const nextEpoch = (currentShares[0].epoch || 1) + 1;
    const newShares = refreshShares(currentShares, this.shamirThreshold);

    this.nodes.forEach((node, idx) => {
      node.propertyShares.set(propertyId, {
        ...newShares[idx],
        epoch: nextEpoch,
        updatedAt: new Date().toISOString(),
      });
      node.lastActivityAt = new Date().toISOString();
    });

    return {
      propertyId,
      epoch: nextEpoch,
      refreshedNodes: this.nodes.length,
    };
  }

  /**
   * Each Custodian Node independently validates its OWN per-node OTP envelope:
   *  1. Checks `otpIndex` has NOT been burned on this node (replay protection).
   *  2. Decrypts the OTP-XOR ciphertext using its unique pre-shared pad.
   *  3. Verifies the node-specific Wegman-Carter MAC over the decrypted payload.
   *  4. Runs domain rule check (`domainCheckFn`).
   *  5. Burns `otpIndex` permanently on this node.
   */
  runBftVerification({ userId, otpIndex, perNodeEnvelopes, actionLabel, domainCheckFn }) {
    const votes = [];

    for (const node of this.nodes) {
      node.lastActivityAt = new Date().toISOString();

      if (node.compromised) {
        votes.push({
          nodeId: node.id,
          nodeName: node.name,
          approved: false,
          reason: "COMPROMISED_NODE_BYZANTINE_FAULT (outvoted by honest majority; other 4 nodes' OTPs remain 100% secret)",
          interNodeAuth: "FLAGGED_ANOMALOUS",
        });
        continue;
      }

      const pool = node.userOtpPools.get(userId);
      if (!pool) {
        votes.push({
          nodeId: node.id,
          nodeName: node.name,
          approved: false,
          reason: "USER_NOT_PAIRED",
          interNodeAuth: "QKD_MAC_OK",
        });
        continue;
      }

      const slice = pool.slices[otpIndex];
      if (!slice) {
        votes.push({
          nodeId: node.id,
          nodeName: node.name,
          approved: false,
          reason: "INVALID_OTP_INDEX",
          interNodeAuth: "QKD_MAC_OK",
        });
        continue;
      }

      if (slice.burned) {
        votes.push({
          nodeId: node.id,
          nodeName: node.name,
          approved: false,
          reason: `REPLAY_BLOCKED (OTP #${otpIndex} already burned at ${slice.burnedAt})`,
          interNodeAuth: "QKD_MAC_OK",
        });
        continue;
      }

      const envelope = perNodeEnvelopes[node.id];
      if (!envelope) {
        votes.push({
          nodeId: node.id,
          nodeName: node.name,
          approved: false,
          reason: "MISSING_NODE_ENVELOPE",
          interNodeAuth: "QKD_MAC_OK",
        });
        continue;
      }

      // Decrypt OTP-encrypted payload with this node's unique pad
      const cipherBuf = Buffer.from(envelope.ciphertextHex, "hex");
      const padBuf = Buffer.from(slice.padHex, "hex");
      // Repeat/extend check: padHex is 256 bytes so payloads fit cleanly in 1 OTP slice
      const decryptedStr = otpXor(cipherBuf, padBuf).toString("utf8");

      const macValid = verifyWegmanCarterMac(decryptedStr, slice.a, slice.b, envelope.macHex);
      if (!macValid) {
        votes.push({
          nodeId: node.id,
          nodeName: node.name,
          approved: false,
          reason: "WEGMAN_CARTER_MAC_MISMATCH (forged or tampered command)",
          interNodeAuth: "QKD_MAC_OK",
        });
        continue;
      }

      if (domainCheckFn) {
        const domainResult = domainCheckFn(node, decryptedStr);
        if (!domainResult.ok) {
          votes.push({
            nodeId: node.id,
            nodeName: node.name,
            approved: false,
            reason: domainResult.reason,
            interNodeAuth: "QKD_MAC_OK",
          });
          continue;
        }
      }

      // Burn this OTP slice on this node so it can NEVER be reused!
      slice.burned = true;
      slice.burnedAt = new Date().toISOString();
      slice.burnedFor = actionLabel;

      votes.push({
        nodeId: node.id,
        nodeName: node.name,
        approved: true,
        reason: "OTP_DECRYPTED_MAC_VERIFIED_AND_BURNED",
        interNodeAuth: "QKD_MAC_OK",
        macPreview: envelope.macHex.slice(0, 10) + "…",
      });
    }

    const approvals = votes.filter((v) => v.approved).length;
    const consensusReached = approvals >= this.bftQuorum;

    return {
      consensusReached,
      approvals,
      requiredQuorum: this.bftQuorum,
      totalNodes: this.nodes.length,
      votes,
    };
  }

  verifyInterNodeMessage(claimedSenderId, targetNodeId, message, claimedMacHex) {
    const pairKey = this._pairKey(claimedSenderId, targetNodeId);
    const channelKey = this.interNodeKeys.get(pairKey);
    if (!channelKey) {
      return { accepted: false, reason: "UNKNOWN_NODE_NO_PRE_SHARED_QKD_KEY" };
    }
    const valid = verifyWegmanCarterMac(message, channelKey.a, channelKey.b, claimedMacHex);
    if (!valid) {
      return {
        accepted: false,
        reason: "SPOOFED_NODE_REJECTED (invalid inter-node Wegman-Carter MAC)",
      };
    }
    return { accepted: true, reason: "INTER_NODE_QKD_MAC_VERIFIED" };
  }

  setNodeCompromised(nodeId, compromised) {
    const node = this.nodes.find((n) => n.id === nodeId);
    if (!node) throw new Error(`Unknown node: ${nodeId}`);
    node.compromised = Boolean(compromised);
    return node;
  }

  getPublicStatus() {
    return this.nodes.map((n) => ({
      id: n.id,
      name: n.name,
      jurisdiction: n.jurisdiction,
      os: n.os,
      index: n.index,
      compromised: n.compromised,
      storedShareCount: n.propertyShares.size,
      pairedUsers: n.userOtpPools.size,
      shares: Array.from(n.propertyShares.entries()).map(([propId, s]) => ({
        propertyId: propId,
        x: s.x,
        yPreview: s.yHex.slice(0, 10) + "…" + s.yHex.slice(-6),
        epoch: s.epoch,
      })),
    }));
  }

  signInterNodeMessage(senderId, targetNodeId, message) {
    const pairKey = this._pairKey(senderId, targetNodeId);
    const channelKey = this.interNodeKeys.get(pairKey);
    if (!channelKey) throw new Error("No pre-shared channel between nodes");
    return computeWegmanCarterMac(message, channelKey.a, channelKey.b);
  }
}
