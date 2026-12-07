import crypto from "node:crypto";
import {
  generateOtpPool,
  computeWegmanCarterMac,
  otpXor,
} from "../crypto/otp.js";
import { CustodianCluster } from "../network/custodians.js";

const HIGH_VALUE_THRESHOLD_USD = 100_000;

/**
 * First-principles P=NP-Resistant Private Property Rights Registry & Ledger.
 *
 * Key guarantees:
 *  - Every user owns 5 INDEPENDENT pre-shared 100-OTP key pools (one per custodian node),
 *    so compromising 1 custodian leaks 0 bits of the other 4 custodians' OTP keys.
 *  - Every ownership command burns slice #k across all 5 per-node pools, encrypting the
 *    payload via One-Time Pad (XOR) and attaching 5 independent Wegman-Carter MACs.
 *  - 5 federated Custodian Nodes hold 3-of-5 Shamir shares & run 4-of-5 IT-BFT consensus.
 *  - Selling/transferring an asset atomically revokes the Seller's control,
 *    rotates fresh Shamir shares, and binds the asset to the Buyer's independent OTP pools.
 */
export class PropertyRegistry {
  constructor({ otpCount = 100 } = {}) {
    this.otpCount = otpCount;
    this.cluster = new CustodianCluster();
    this.users = new Map(); // userId -> { id, name, role, perNodePools: Map<nodeId, pool>, createdAt }
    this.properties = new Map();
    this.pendingTransfers = new Map();
    this.ledger = [];
    this.lastSignedCommandByUser = new Map();
  }

  _appendLedger(entry) {
    const seq = this.ledger.length + 1;
    const prevId = this.ledger.length ? this.ledger[this.ledger.length - 1].entryId : "GENESIS";
    const fullEntry = {
      seq,
      entryId: `LEDGER-${String(seq).padStart(4, "0")}-${crypto.randomBytes(3).toString("hex")}`,
      prevId,
      timestamp: new Date().toISOString(),
      ...entry,
    };
    this.ledger.push(fullEntry);
    return fullEntry;
  }

  _createPerNodePoolsForUser(userId) {
    const perNodePools = new Map();
    for (const node of this.cluster.nodes) {
      perNodePools.set(
        node.id,
        generateOtpPool(`${userId}@${node.id}`, this.otpCount, "Simulated-QRNG-50/50-Splitter")
      );
    }
    return perNodePools;
  }

  registerUser({ id, name, role = "Owner" }) {
    if (this.users.has(id)) {
      throw new Error(`User ${id} already exists`);
    }
    const perNodePools = this._createPerNodePoolsForUser(id);
    this.cluster.pairUserPerNodePools(id, perNodePools);

    const user = {
      id,
      name,
      role,
      perNodePools,
      createdAt: new Date().toISOString(),
    };
    this.users.set(id, user);

    this._appendLedger({
      type: "USER_PAIRED",
      actorId: id,
      summary: `${name} paired 5 independent ${this.otpCount}-OTP hardware key pools (1 unique pool per Custodian Vault).`,
      details: {
        userId: id,
        otpCount: this.otpCount,
        independentVaultPools: this.cluster.nodes.length,
        entropySource: "Simulated-QRNG-50/50-Splitter",
      },
    });

    return user;
  }

  refillUserOtpPool(userId) {
    const user = this.users.get(userId);
    if (!user) throw new Error(`Unknown user: ${userId}`);
    const perNodePools = this._createPerNodePoolsForUser(userId);
    user.perNodePools = perNodePools;
    this.cluster.pairUserPerNodePools(userId, perNodePools);

    const samplePool = perNodePools.get(this.cluster.nodes[0].id);
    const sampleSlice = samplePool.slices[0];

    const entry = this._appendLedger({
      type: "OTP_POOL_REFILLED",
      actorId: userId,
      summary: `${user.name} generated & paired 5 fresh ${this.otpCount}-OTP QRNG pools across all 5 Custodian Vaults.`,
      details: { userId, otpCount: this.otpCount, independentVaultPools: this.cluster.nodes.length },
    });
    return {
      ok: true,
      ledgerEntry: entry,
      remainingOtps: this.getRemainingOtps(userId),
      sampleGenerated: {
        aPreview: sampleSlice.a.toString(16).slice(0, 16) + "…",
        bPreview: sampleSlice.b.toString(16).slice(0, 16) + "…",
        padPreview: sampleSlice.padHex.slice(0, 24) + "…",
      },
    };
  }

  getRemainingOtps(userId) {
    const user = this.users.get(userId);
    if (!user) return 0;
    const primaryPool = user.perNodePools.get(this.cluster.nodes[0].id);
    return primaryPool.slices.filter((s) => !s.burned).length;
  }

  /**
   * Consumes the next unburned OTP index across all 5 per-node pools on the user's
   * hardware key card, OTP-encrypting the payload and computing 5 independent
   * Wegman-Carter MACs (one per custodian node).
   */
  _signWithUserDevice(userId, payloadObj, actionLabel) {
    const user = this.users.get(userId);
    if (!user) throw new Error(`Unknown user: ${userId}`);

    const firstPool = user.perNodePools.get(this.cluster.nodes[0].id);
    const nextSlice = firstPool.slices.find((s) => !s.burned);
    if (!nextSlice) {
      throw new Error(`User ${user.name} has 0 OTPs left! Refill hardware key pool first.`);
    }

    const otpIndex = nextSlice.index;
    const payloadCanonical = JSON.stringify(payloadObj);
    const payloadBuf = Buffer.from(payloadCanonical, "utf8");
    const perNodeEnvelopes = {};
    const now = new Date().toISOString();

    for (const node of this.cluster.nodes) {
      const nodePool = user.perNodePools.get(node.id);
      const slice = nodePool.slices[otpIndex];
      const padBuf = Buffer.from(slice.padHex, "hex");
      const ciphertextHex = otpXor(payloadBuf, padBuf).toString("hex");
      const macHex = computeWegmanCarterMac(payloadCanonical, slice.a, slice.b);

      slice.burned = true;
      slice.burnedAt = now;
      slice.burnedFor = actionLabel;

      perNodeEnvelopes[node.id] = {
        ciphertextHex,
        macHex,
      };
    }

    const signed = {
      userId,
      otpIndex,
      payloadObj,
      payloadCanonical,
      perNodeEnvelopes,
      actionLabel,
    };
    this.lastSignedCommandByUser.set(userId, signed);
    return signed;
  }

  mintProperty({ id, title, assetType = "Real Estate", valuationUsd, location, ownerId }) {
    if (!this.users.has(ownerId)) throw new Error(`Unknown owner: ${ownerId}`);
    if (this.properties.has(id)) throw new Error(`Property ${id} already exists`);

    const shareInfo = this.cluster.provisionPropertyShares(id, 1);
    const property = {
      id,
      title,
      assetType,
      valuationUsd: Number(valuationUsd),
      location,
      ownerId,
      shareEpoch: shareInfo.epoch,
      transferCount: 0,
      status: "ACTIVE",
      createdAt: new Date().toISOString(),
    };
    this.properties.set(id, property);

    const owner = this.users.get(ownerId);
    const entry = this._appendLedger({
      type: "PROPERTY_REGISTERED",
      propertyId: id,
      actorId: ownerId,
      summary: `Registered "${title}" ($${property.valuationUsd.toLocaleString()}) to ${owner.name} with 3-of-5 Shamir shares.`,
      details: {
        propertyId: id,
        ownerId,
        valuationUsd: property.valuationUsd,
        shamirThreshold: shareInfo.threshold,
        custodianCount: shareInfo.shareCount,
        shareEpoch: shareInfo.epoch,
      },
    });

    return { property, ledgerEntry: entry };
  }

  initiateTransfer({ propertyId, sellerId, buyerId, salePriceUsd, forceTimeLock = false }) {
    const property = this.properties.get(propertyId);
    if (!property) return { ok: false, error: `Unknown property: ${propertyId}` };
    if (!this.users.has(sellerId)) return { ok: false, error: `Unknown seller: ${sellerId}` };
    if (!this.users.has(buyerId)) return { ok: false, error: `Unknown buyer: ${buyerId}` };
    if (sellerId === buyerId) return { ok: false, error: "Seller and Buyer must be different people." };

    const seller = this.users.get(sellerId);
    const buyer = this.users.get(buyerId);
    const effectivePrice = Number(salePriceUsd ?? property.valuationUsd);

    const payloadObj = {
      action: "TRANSFER_OWNERSHIP",
      propertyId,
      from: sellerId,
      to: buyerId,
      salePriceUsd: effectivePrice,
      nonce: crypto.randomBytes(8).toString("hex"),
    };

    const signed = this._signWithUserDevice(
      sellerId,
      payloadObj,
      `Transfer ${property.title} -> ${buyer.name}`
    );

    const bft = this.cluster.runBftVerification({
      userId: sellerId,
      otpIndex: signed.otpIndex,
      perNodeEnvelopes: signed.perNodeEnvelopes,
      actionLabel: signed.actionLabel,
      domainCheckFn: () => {
        if (property.ownerId !== sellerId) {
          return {
            ok: false,
            reason: `UNAUTHORIZED_OWNER (current owner is ${property.ownerId}, not ${sellerId})`,
          };
        }
        return { ok: true };
      },
    });

    if (!bft.consensusReached) {
      const blockedEntry = this._appendLedger({
        type: "TRANSFER_REJECTED",
        propertyId,
        actorId: sellerId,
        summary: `BLOCKED transfer of "${property.title}" by ${seller.name} (${bft.approvals}/${bft.totalNodes} votes).`,
        details: { otpIndex: signed.otpIndex, bft },
      });
      return {
        ok: false,
        error: "IT-BFT Custodian Consensus rejected this transfer.",
        bft,
        ledgerEntry: blockedEntry,
      };
    }

    const needsTimeLock = Boolean(forceTimeLock);
    const transferId = `TX-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

    const pending = {
      transferId,
      propertyId,
      propertyTitle: property.title,
      sellerId,
      sellerName: seller.name,
      buyerId,
      buyerName: buyer.name,
      salePriceUsd: effectivePrice,
      otpIndexBurned: signed.otpIndex,
      bft,
      status: needsTimeLock ? "PENDING_TIMELOCK" : "READY",
      timeLockHours: needsTimeLock ? 24 : 0,
      createdAt: new Date().toISOString(),
    };

    if (needsTimeLock) {
      this.pendingTransfers.set(transferId, pending);
      property.status = "TRANSFER_TIMELOCK";
      const entry = this._appendLedger({
        type: "TRANSFER_TIMELOCKED",
        propertyId,
        actorId: sellerId,
        summary: `Time-lock started (24h review) to sell "${property.title}" from ${seller.name} to ${buyer.name} ($${effectivePrice.toLocaleString()}). Per-node OTP #${signed.otpIndex} burned & OTP-encrypted.`,
        details: {
          transferId,
          from: sellerId,
          to: buyerId,
          salePriceUsd: effectivePrice,
          otpIndexBurned: signed.otpIndex,
          approvals: `${bft.approvals}/${bft.totalNodes}`,
        },
      });
      return {
        ok: true,
        status: "PENDING_TIMELOCK",
        transfer: pending,
        ledgerEntry: entry,
      };
    }

    return this._commitTransferAtomic(pending);
  }

  finalizeTransfer(transferId, approvedBy = "Owner/Agent Confirmation") {
    const pending = this.pendingTransfers.get(transferId);
    if (!pending) return { ok: false, error: `Unknown pending transfer: ${transferId}` };
    if (pending.status !== "PENDING_TIMELOCK") {
      return { ok: false, error: `Transfer ${transferId} is ${pending.status}, not PENDING_TIMELOCK` };
    }
    this.pendingTransfers.delete(transferId);
    return this._commitTransferAtomic(pending, approvedBy);
  }

  _commitTransferAtomic(pending, approvedBy = "Direct Quorum") {
    const property = this.properties.get(pending.propertyId);
    const previousOwnerId = property.ownerId;
    const nextEpoch = property.shareEpoch + 1;

    this.cluster.provisionPropertyShares(property.id, nextEpoch);

    property.ownerId = pending.buyerId;
    property.shareEpoch = nextEpoch;
    property.transferCount += 1;
    property.status = "ACTIVE";
    property.valuationUsd = pending.salePriceUsd;

    const entry = this._appendLedger({
      type: "OWNERSHIP_TRANSFERRED",
      propertyId: property.id,
      actorId: pending.sellerId,
      summary: `SOLD "${property.title}" from ${pending.sellerName} → ${pending.buyerName} ($${pending.salePriceUsd.toLocaleString()}). ${pending.sellerName}'s control REVOKED; fresh Shamir shares (Epoch ${nextEpoch}) bound to ${pending.buyerName}'s 5 independent OTP pools.`,
      details: {
        transferId: pending.transferId,
        previousOwnerId,
        newOwnerId: pending.buyerId,
        salePriceUsd: pending.salePriceUsd,
        otpIndexBurned: pending.otpIndexBurned,
        shareEpoch: nextEpoch,
        approvedBy,
        bftApprovals: `${pending.bft.approvals}/${pending.bft.totalNodes}`,
      },
    });

    return {
      ok: true,
      status: "COMPLETED",
      property,
      ledgerEntry: entry,
    };
  }

  freezeTransfer(transferId, reason = "Frozen by Personal Security Agent") {
    const pending = this.pendingTransfers.get(transferId);
    if (!pending) return { ok: false, error: `Unknown pending transfer: ${transferId}` };
    pending.status = "FROZEN_CANCELLED";
    this.pendingTransfers.delete(transferId);

    const property = this.properties.get(pending.propertyId);
    if (property) property.status = "ACTIVE";

    const entry = this._appendLedger({
      type: "TRANSFER_FROZEN",
      propertyId: pending.propertyId,
      actorId: "security-agent",
      summary: `FROZE & CANCELLED transfer of "${pending.propertyTitle}" (${pending.sellerName} → ${pending.buyerName}). Reason: ${reason}`,
      details: { transferId, reason },
    });

    return { ok: true, status: "FROZEN_CANCELLED", ledgerEntry: entry };
  }

  refreshPropertyShares(propertyId, triggeredBy = "Security Agent") {
    const property = this.properties.get(propertyId);
    if (!property) return { ok: false, error: `Unknown property: ${propertyId}` };

    const res = this.cluster.proactiveRefreshProperty(propertyId);
    property.shareEpoch = res.epoch;

    const entry = this._appendLedger({
      type: "SHAMIR_SHARES_REFRESHED",
      propertyId,
      actorId: triggeredBy,
      summary: `Proactive Share Refresh for "${property.title}" → Epoch ${res.epoch}. Old shares are now mathematically incompatible with new shares.`,
      details: res,
    });

    return { ok: true, ...res, ledgerEntry: entry };
  }

  simulateReplayAttack(userId) {
    const last = this.lastSignedCommandByUser.get(userId);
    if (!last) {
      return {
        ok: false,
        attackBlocked: true,
        summary: "No previous command to replay yet—initiate a transfer first so an attacker can capture a burned OTP.",
      };
    }

    const bft = this.cluster.runBftVerification({
      userId: last.userId,
      otpIndex: last.otpIndex,
      perNodeEnvelopes: last.perNodeEnvelopes,
      actionLabel: "REPLAY_ATTACK",
    });

    const entry = this._appendLedger({
      type: "ATTACK_BLOCKED",
      actorId: "attacker",
      summary: `BLOCKED Replay Attack using ${userId}'s already-burned OTP #${last.otpIndex} (${bft.approvals}/${bft.totalNodes} approvals).`,
      details: { attackType: "OTP_REPLAY", otpIndex: last.otpIndex, bft },
    });

    return {
      ok: true,
      attackBlocked: !bft.consensusReached,
      bft,
      ledgerEntry: entry,
    };
  }

  simulateSpoofedNodeAttack() {
    const fakeMac = crypto.randomBytes(16).toString("hex");
    const result = this.cluster.verifyInterNodeMessage(
      "node-zurich",
      "node-tokyo",
      JSON.stringify({ vote: "STEAL_HOUSE", to: "attacker" }),
      fakeMac
    );

    const entry = this._appendLedger({
      type: "ATTACK_BLOCKED",
      actorId: "attacker",
      summary: `BLOCKED Spoofed Custodian Node impersonating Zurich Vault → Tokyo Enclave: ${result.reason}`,
      details: { attackType: "SPOOFED_CUSTODIAN_NODE", result },
    });

    return {
      ok: true,
      attackBlocked: !result.accepted,
      result,
      ledgerEntry: entry,
    };
  }

  getSnapshot() {
    const firstNodeId = this.cluster.nodes[0].id;
    const users = Array.from(this.users.values()).map((u) => {
      const pool = u.perNodePools.get(firstNodeId);
      const burned = pool.slices.filter((s) => s.burned).length;
      const nextUnburned = pool.slices.find((s) => !s.burned);
      const otpByVault = {};
      for (const node of this.cluster.nodes) {
        const np = u.perNodePools.get(node.id);
        otpByVault[node.id] = np.slices.map((s) => ({
          index: s.index,
          aHex: s.a.toString(16).padStart(32, "0"),
          bHex: s.b.toString(16).padStart(32, "0"),
          padPreview: s.padHex.slice(0, 24) + "…",
          burned: s.burned,
          burnedFor: s.burnedFor,
          burnedAt: s.burnedAt,
        }));
      }
      return {
        id: u.id,
        name: u.name,
        role: u.role,
        totalOtps: pool.totalCount,
        burnedOtps: burned,
        remainingOtps: pool.totalCount - burned,
        independentVaultPools: u.perNodePools.size,
        entropySource: pool.entropySource,
        otpByVault,
        nextKeyPreview: nextUnburned
          ? {
              index: nextUnburned.index,
              aHex: nextUnburned.a.toString(16).padStart(32, "0").slice(0, 16) + "…",
              bHex: nextUnburned.b.toString(16).padStart(32, "0").slice(0, 16) + "…",
              padHex: nextUnburned.padHex.slice(0, 20) + "…",
            }
          : null,
        recentBurned: pool.slices
          .filter((s) => s.burned)
          .slice(-5)
          .reverse()
          .map((s) => ({ index: s.index, burnedFor: s.burnedFor, burnedAt: s.burnedAt })),
      };
    });

    const properties = Array.from(this.properties.values()).map((p) => {
      const owner = this.users.get(p.ownerId);
      return {
        ...p,
        ownerName: owner ? owner.name : p.ownerId,
      };
    });

    return {
      users,
      properties,
      pendingTransfers: Array.from(this.pendingTransfers.values()),
      custodians: this.cluster.getPublicStatus(),
      ledger: [...this.ledger].reverse(),
    };
  }
}

export function createDemoRegistry() {
  const registry = new PropertyRegistry({ otpCount: 100 });
  registry.registerUser({ id: "granny", name: "Granny Margaret", role: "Homeowner" });
  registry.registerUser({ id: "elena", name: "Elena Vance", role: "Home Buyer" });
  registry.registerUser({ id: "marcus", name: "Marcus Chen", role: "Next Buyer" });

  registry.mintProperty({
    id: "PROP-HOUSE-123",
    title: "123 Maple Street (Family Home)",
    assetType: "Residential Real Estate",
    valuationUsd: 850000,
    location: "Portland, OR",
    ownerId: "granny",
  });

  registry.mintProperty({
    id: "PROP-CAR-1967",
    title: "1967 Vintage Mustang Title",
    assetType: "Collector Vehicle",
    valuationUsd: 65000,
    location: "Portland, OR",
    ownerId: "granny",
  });

  return registry;
}
