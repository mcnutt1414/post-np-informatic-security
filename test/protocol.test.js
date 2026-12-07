import test from "node:test";
import assert from "node:assert/strict";
import { splitSecret, reconstructSecret, refreshShares } from "../src/crypto/shamir.js";
import {
  randomFieldElement,
  computeWegmanCarterMac,
  verifyWegmanCarterMac,
} from "../src/crypto/otp.js";
import { createDemoRegistry } from "../src/ledger/registry.js";
import { PersonalSecurityAgent } from "../src/agent/securityAgent.js";
import { GlobalNetworkSimulator } from "../src/network/globalSim.js";

test("Shamir 3-of-5 Secret Sharing reconstructs exact secret and supports Proactive Refresh", () => {
  const secret = randomFieldElement();
  const shares = splitSecret(secret, 5, 3);
  assert.equal(shares.length, 5);

  // Any 3 shares reconstruct the exact secret
  assert.equal(reconstructSecret([shares[0], shares[2], shares[4]]), secret);
  assert.equal(reconstructSecret([shares[1], shares[3], shares[4]]), secret);

  // Proactive Share Refresh rotates every share while keeping f(0) unchanged
  const refreshed = refreshShares(shares, 3);
  assert.notEqual(refreshed[0].yHex, shares[0].yHex);
  assert.equal(reconstructSecret([refreshed[0], refreshed[1], refreshed[2]]), secret);

  // Mixing old and new shares fails to recover the secret
  assert.notEqual(reconstructSecret([shares[0], refreshed[1], refreshed[2]]), secret);
});

test("Wegman-Carter MAC verifies authentic messages and rejects tampered messages", () => {
  const a = randomFieldElement();
  const b = randomFieldElement();
  const msg = JSON.stringify({ action: "TRANSFER", property: "123 Maple St", to: "elena" });
  const tag = computeWegmanCarterMac(msg, a, b);

  assert.equal(verifyWegmanCarterMac(msg, a, b, tag), true);
  assert.equal(
    verifyWegmanCarterMac(msg.replace("elena", "attacker"), a, b, tag),
    false
  );
});

test("Atomic House Sale settles instantly by default and supports opt-in Time-Lock", () => {
  const registry = createDemoRegistry();

  // Default: Instant Atomic Finality (HFT-ready, 0ms time-lock)
  const instantSale = registry.initiateTransfer({
    propertyId: "PROP-HOUSE-123",
    sellerId: "granny",
    buyerId: "elena",
    salePriceUsd: 850000,
  });
  assert.equal(instantSale.ok, true);
  assert.equal(instantSale.status, "COMPLETED");
  assert.equal(instantSale.property.ownerId, "elena");
  assert.equal(instantSale.property.shareEpoch, 2);
  assert.equal(registry.getRemainingOtps("granny"), 99);

  // Granny tries to transfer the house again with a fresh valid OTP -> MUST BE REJECTED
  const grannyRetry = registry.initiateTransfer({
    propertyId: "PROP-HOUSE-123",
    sellerId: "granny",
    buyerId: "marcus",
    salePriceUsd: 1,
  });
  assert.equal(grannyRetry.ok, false);
  assert.equal(grannyRetry.bft.approvals, 0);

  // Elena (new owner) can independently sell to Marcus with opt-in Time-Lock
  const elenaSell = registry.initiateTransfer({
    propertyId: "PROP-HOUSE-123",
    sellerId: "elena",
    buyerId: "marcus",
    salePriceUsd: 900000,
    forceTimeLock: true,
  });
  assert.equal(elenaSell.ok, true);
  assert.equal(elenaSell.status, "PENDING_TIMELOCK");
  const finRes = registry.finalizeTransfer(elenaSell.transfer.transferId, "Elena Confirmed");
  assert.equal(finRes.ok, true);
  assert.equal(finRes.property.ownerId, "marcus");
  assert.equal(registry.getRemainingOtps("elena"), 99);
});

test("Replay attacks, spoofed custodian nodes, and 1 compromised node are defeated", () => {
  const registry = createDemoRegistry();

  // Transfer low-value car ($65k -> immediate commit)
  const res = registry.initiateTransfer({
    propertyId: "PROP-CAR-1967",
    sellerId: "granny",
    buyerId: "elena",
    salePriceUsd: 65000,
  });
  assert.equal(res.ok, true);
  assert.equal(res.status, "COMPLETED");

  // 1. Replay the burned OTP -> 0/5 approvals
  const replay = registry.simulateReplayAttack("granny");
  assert.equal(replay.attackBlocked, true);
  assert.equal(replay.bft.approvals, 0);

  // 2. Spoof a custodian node without pre-shared QKD/OTP key -> rejected
  const spoof = registry.simulateSpoofedNodeAttack();
  assert.equal(spoof.attackBlocked, true);

  // 3. Compromise 1 of 5 custodian nodes -> honest 4/5 IT-BFT quorum STILL succeeds!
  registry.cluster.setNodeCompromised("node-tokyo", true);
  const transferUnderAttack = registry.initiateTransfer({
    propertyId: "PROP-CAR-1967",
    sellerId: "elena",
    buyerId: "marcus",
    salePriceUsd: 70000,
  });
  assert.equal(transferUnderAttack.ok, true);
  assert.equal(transferUnderAttack.property.ownerId, "marcus");

  // 4. Verify per-node OTP pools are mathematically independent (Zurich != Tokyo)
  const zurichSlice0 = registry.cluster.nodes[0].userOtpPools.get("granny").slices[0];
  const tokyoSlice0 = registry.cluster.nodes[1].userOtpPools.get("granny").slices[0];
  assert.notEqual(zurichSlice0.a, tokyoSlice0.a);
  assert.notEqual(zurichSlice0.b, tokyoSlice0.b);
  assert.notEqual(zurichSlice0.padHex, tokyoSlice0.padHex);
});

test("Optional Granny Security Agent detects threats, freezes time-locks, and auto-defends", () => {
  const registry = createDemoRegistry();
  const agent = new PersonalSecurityAgent(registry, { enabled: true, guardedUserId: "granny" });

  // Healthy baseline
  let report = agent.inspect();
  assert.equal(report.threatLevel, "GREEN");

  // Compromise 1 node + start an opt-in time-locked transfer -> Agent raises AMBER alerts
  registry.cluster.setNodeCompromised("node-zurich", true);
  const initRes = registry.initiateTransfer({
    propertyId: "PROP-HOUSE-123",
    sellerId: "granny",
    buyerId: "elena",
    salePriceUsd: 850000,
    forceTimeLock: true,
  });
  report = agent.inspect();
  assert.equal(report.threatLevel, "AMBER");
  assert.equal(report.recommendations.hasPendingTimeLock, true);
  assert.equal(report.recommendations.shouldRefreshShares, true);

  // Agent freezes the suspicious transfer & auto-defends (proactive share refresh)
  const freezeRes = registry.freezeTransfer(initRes.transfer.transferId, "Granny clicked Freeze");
  assert.equal(freezeRes.ok, true);
  assert.equal(registry.properties.get("PROP-HOUSE-123").ownerId, "granny");

  const defendRes = agent.autoDefend();
  assert.equal(defendRes.ok, true);
  assert.equal(registry.properties.get("PROP-HOUSE-123").shareEpoch, 2);
});

test("1,000-Node Global Simulator survives region seizure & OS zero-day and fail-safe halts on black swan", () => {
  const sim = new GlobalNetworkSimulator();
  assert.equal(sim.nodes.length, 1000);

  // Seizing all North America (220 nodes) leaves 780 honest >= 667 quorum -> both safe
  const naSeize = sim.applyScenario({ type: "REGION_SEIZURE", target: "na" });
  assert.equal(naSeize.compromisedNodes, 220);
  assert.equal(naSeize.consensusSafe, true);
  assert.equal(naSeize.secrecySafe, true);

  // Zero-day on all Hardened Linux (200 nodes) -> still safe
  const linuxZeroDay = sim.applyScenario({ type: "OS_ZERO_DAY", target: "Hardened Linux" });
  assert.equal(linuxZeroDay.compromisedNodes, 200);
  assert.equal(linuxZeroDay.consensusSafe, true);
  assert.equal(linuxZeroDay.secrecySafe, true);

  // Combined Black Swan (~376 nodes) -> fail-safe halts consensus, but Shamir secrecy STILL holds (< 501)!
  const blackSwan = sim.applyScenario({ type: "COMBINED_BLACK_SWAN" });
  assert.equal(blackSwan.consensusSafe, false);
  assert.equal(blackSwan.secrecySafe, true);
});
