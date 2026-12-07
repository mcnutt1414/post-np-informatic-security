/**
 * Optional Personal Security Agent ("Granny Guardian").
 *
 * Design principles:
 *  - Completely OPTIONAL: Users can turn the agent off and interact with the
 *    raw P=NP-resistant protocol directly, or turn it on for plain-English UX
 *    and 24/7 automated surveillance.
 *  - Never holds custody of the user's OTPs on its own—it monitors the public
 *    ledger, pending time-locks, custodian health, and OTP pool balance, and
 *    can trigger protective actions (time-lock freezes, proactive share refreshes).
 */
export class PersonalSecurityAgent {
  constructor(registry, { enabled = true, guardedUserId = "granny" } = {}) {
    this.registry = registry;
    this.enabled = enabled;
    this.guardedUserId = guardedUserId;
    this.lowOtpThreshold = 20;
    this.autoDefenseCount = 0;
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    return this.enabled;
  }

  setGuardedUser(userId) {
    if (!this.registry.users.has(userId)) {
      throw new Error(`Unknown user: ${userId}`);
    }
    this.guardedUserId = userId;
  }

  /**
   * Runs continuous surveillance checks against the live registry state and
   * translates cryptographic telemetry into calm, actionable Granny-friendly guidance.
   */
  inspect() {
    const snapshot = this.registry.getSnapshot();
    const user = snapshot.users.find((u) => u.id === this.guardedUserId) || snapshot.users[0];
    const ownedProps = snapshot.properties.filter((p) => p.ownerId === user.id);
    const compromisedNodes = snapshot.custodians.filter((n) => n.compromised);
    const pendingForUser = snapshot.pendingTransfers.filter(
      (t) => t.sellerId === user.id || t.buyerId === user.id
    );
    const recentAttacks = snapshot.ledger.filter(
      (e) => e.type === "ATTACK_BLOCKED" || e.type === "TRANSFER_REJECTED"
    );

    const alerts = [];
    let threatLevel = "GREEN"; // GREEN | AMBER | RED

    // 1. Check pending high-value time-locks
    for (const tx of pendingForUser) {
      threatLevel = "AMBER";
      alerts.push({
        id: `timelock-${tx.transferId}`,
        severity: "warning",
        title: `Sale paused in 24-hour safety lock`,
        grannyText:
          tx.sellerId === user.id
            ? `Someone started selling "${tx.propertyTitle}" to ${tx.buyerName} for $${tx.salePriceUsd.toLocaleString()}. If this was you, tap Approve Sale. If NOT, tap Freeze Immediately!`
            : `${tx.sellerName} is transferring "${tx.propertyTitle}" to you. Waiting for final safety-lock approval.`,
        technicalText: `Transfer ${tx.transferId} passed ${tx.bft.approvals}/${tx.bft.totalNodes} IT-BFT quorum (OTP #${tx.otpIndexBurned} burned) and is held in 24h time-lock.`,
        transferId: tx.transferId,
      });
    }

    // 2. Check compromised custodian nodes
    if (compromisedNodes.length > 0) {
      threatLevel = compromisedNodes.length >= 2 ? "RED" : "AMBER";
      const names = compromisedNodes.map((n) => n.name).join(", ");
      alerts.push({
        id: "node-compromise",
        severity: compromisedNodes.length >= 2 ? "critical" : "warning",
        title: `${compromisedNodes.length} safety vault${compromisedNodes.length > 1 ? "s" : ""} acting strangely`,
        grannyText:
          compromisedNodes.length === 1
            ? `${names} looks compromised, but don't worry—your other 4 vaults automatically outvote it and your deed is completely safe. Tap "Auto-Defend" to scramble your vault pieces.`
            : `${names} are compromised! Quorum is at risk—freeze any pending transfers and rotate vault custodians immediately.`,
        technicalText: `Byzantine fault detected on [${names}]. Honest nodes: ${
          snapshot.custodians.length - compromisedNodes.length
        }/${snapshot.custodians.length} (quorum requires ${this.registry.cluster.bftQuorum}).`,
      });
    }

    // 3. Check OTP pool balance
    if (user.remainingOtps <= this.lowOtpThreshold) {
      if (threatLevel === "GREEN") threatLevel = "AMBER";
      alerts.push({
        id: "low-otps",
        severity: "warning",
        title: `Running low on safety tickets (${user.remainingOtps} left)`,
        grannyText: `You only have ${user.remainingOtps} single-use safety tickets left on your key device. Tap "Refill 100 Tickets" to pair a fresh pack.`,
        technicalText: `Pre-shared QRNG OTP pool for ${user.id} is at ${user.remainingOtps}/${user.totalOtps}.`,
      });
    }

    // 4. Surface recent blocked attacks
    if (recentAttacks.length > 0) {
      const latest = recentAttacks[0];
      alerts.push({
        id: `attack-${latest.entryId}`,
        severity: "info",
        title: `${recentAttacks.length} attack attempt${recentAttacks.length > 1 ? "s" : ""} blocked`,
        grannyText: `Good news—our vaults caught and stopped a suspicious attempt (${latest.summary}). Nothing was lost.`,
        technicalText: `Latest blocked event [${latest.type}] at ${latest.timestamp}.`,
      });
    }

    const totalValue = ownedProps.reduce((sum, p) => sum + p.valuationUsd, 0);
    const plainEnglishHeadline =
      threatLevel === "GREEN"
        ? `All clear, ${user.name}. Your ${ownedProps.length} propert${
            ownedProps.length === 1 ? "y" : "ies"
          } ($${totalValue.toLocaleString()}) ${
            ownedProps.length === 1 ? "is" : "are"
          } safely split across 5 independent vaults. You have ${user.remainingOtps} safety tickets ready.`
        : threatLevel === "AMBER"
        ? `Attention, ${user.name}: I spotted ${alerts.length} item${
            alerts.length === 1 ? "" : "s"
          } for your review below. Your property is still locked and protected.`
        : `Urgent alert, ${user.name}: Multiple safety vaults need immediate attention!`;

    return {
      enabled: this.enabled,
      guardedUserId: user.id,
      guardedUserName: user.name,
      threatLevel,
      plainEnglishHeadline,
      alerts,
      autoDefenseCount: this.autoDefenseCount,
      recommendations: {
        shouldRefreshShares: compromisedNodes.length > 0 || recentAttacks.length > 0,
        shouldRefillOtps: user.remainingOtps <= this.lowOtpThreshold,
        hasPendingTimeLock: pendingForUser.length > 0,
      },
    };
  }

  /**
   * Executes one-click automated defense for Granny:
   *  - Proactively refreshes Shamir shares for all owned properties.
   *  - Refills OTP pool if below threshold.
   */
  autoDefend() {
    if (!this.enabled) {
      return { ok: false, error: "Security Agent is currently turned OFF." };
    }
    const actions = [];
    const snapshot = this.registry.getSnapshot();
    const ownedProps = snapshot.properties.filter((p) => p.ownerId === this.guardedUserId);

    for (const prop of ownedProps) {
      const res = this.registry.refreshPropertyShares(prop.id, "Granny Security Agent");
      actions.push(`Refreshed Shamir shares for "${prop.title}" → Epoch ${res.epoch}`);
    }

    const remaining = this.registry.getRemainingOtps(this.guardedUserId);
    if (remaining <= this.lowOtpThreshold) {
      this.registry.refillUserOtpPool(this.guardedUserId);
      actions.push(`Paired a fresh 100-OTP safety ticket pack for ${this.guardedUserId}`);
    }

    this.autoDefenseCount += 1;
    return {
      ok: true,
      actions,
      summary:
        actions.length > 0
          ? actions.join("; ")
          : "All vaults are healthy—no emergency changes needed.",
    };
  }
}
