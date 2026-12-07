// 19-Slide Interactive Animated Walkthrough Popup Modal
// Structure:
//   Act I   (1–2):   The Problem (merged) & Information-Theoretic Premise
//   Act II  (3–8):   One Dedicated Slide per Cryptographic Principle
//   Act III (9–12):  How the System Works (Obvious Step-by-Step)
//   Act IV  (13–19): Concrete Specs & Real-World Q&A (Getting OTPs, Visa <-> Bank, Text, House, $1B, Stolen Card, Optional Agent)

(function () {
  let wtStep = 0;
  let wtOpen = false;
  let wtAnimId = null;
  let wtPhotons = [];
  let wtShamir = { cur: [0.46, 0.08, -0.015], tgt: [0.46, 0.08, -0.015], prog: 1, epoch: 1, last: 0 };

  const SLIDES = [
    {
      kicker: "The Problem",
      title: "Current encryption breaks if P = NP",
      body: "Bitcoin, Solana, and HTTPS all hang a public padlock on your assets. If quantum computing, AI, or P = NP creates a skeleton key, an attacker forges a valid signature from your public address—and stacking 100 copies of the same lock fails for pennies.",
    },
    {
      kicker: "The Premise",
      title: "Security that never weakens as compute grows",
      body: "Instead of betting on hard math puzzles, we use Information-Theoretic Cryptography. Whether attacker compute doubles, quadruples, or scales by 10¹⁰⁰×, security drops by literally 0 bits.",
    },
    {
      kicker: "Building Block · 1 of 6",
      title: "Quantum Coin Flip (QRNG) — Bigger Than Every Grain of Sand on Earth",
      body: "A QRNG shoots light at a half-mirror (`0` bounce, `1` pass-through) 256 times to build one key—creating 2²⁵⁶ (~10⁷⁷) possibilities, almost as many as atoms in the entire universe! Even if all 8 billion people on Earth rolled a billion keys every second for 14 billion years, two people would never roll the same key—and every key is scoped to your account anyway.",
    },
    {
      kicker: "Building Block · 2 of 6",
      title: "One-Time Pad — The Tear-Off Secret Number",
      body: "Suppose your secret number is 3, and you and your friend both wrote down the same random number 7 earlier. You add them (3 + 7 = 10) and yell '10' across the room! A spy hearing '10' has zero clues—it could be 8 + 2, 1 + 9, or 3 + 7. Your friend subtracts 7 to get 3, then rips up the paper so 7 is never used again.",
    },
    {
      kicker: "Building Block · 3 of 6",
      title: "Wegman–Carter MAC — Why 1 Dot Can’t Reveal a Line",
      body: "What if a bully changes your message from 'Pay Maya' to 'Pay Bully'? You and the vault share two secret random numbers (say slope 2 and shift 5) and stamp your message number M with Stamp = 2 × M + 5. Draw 1 dot on graph paper—you can spin ANY line through 1 dot! Without knowing your secret slope, the bully can only blind-guess (1 in 2¹²⁷ odds, checked in ~200ns).",
    },
    {
      kicker: "Building Block · 4 of 6",
      title: "Shamir’s Secret Sharing — Hiding Locker Code '10' Across 5 Friends",
      body: "Imagine your secret locker code is 10, and you want ANY 3 of 5 friends to open it—without 1 or 2 friends knowing even a single digit. Instead of giving Friend 1 the '1' and Friend 2 the '0', we mix 10 with random numbers so they hold scrambled numbers (17, 32, 55, 86, 125). Alone, 17 tells a thief nothing—combine any 3, the mixing cancels out, and 10 pops right back out!",
    },
    {
      kicker: "Building Block · 5 of 6",
      title: "Proactive Refresh — Shuffling the Puzzle Pieces (10 + 0 = 10)",
      body: "What if a thief steals Friend 1's number (17) in January and steals Friend 2's number in March? Every month, all 5 friends add fresh random numbers that cancel out to zero (10 + 0 = 10). Your locker code is still 10, but everyone's number changes (17 → 41)—so January's stolen piece won't fit with March's, like mixing two different jigsaw puzzles!",
    },
    {
      kicker: "Building Block · 6 of 6",
      title: "Byzantine Fault Tolerance (BFT) — Outvoting a Liar",
      body: "Imagine 5 kids in 5 different rooms have to agree on whether you traded your bike to Maya—but 1 kid might be a liar trying to trick everyone. If the rule says at least 4 out of 5 must agree, 1 liar can't ruin the vote! Surviving liars like that is called Byzantine Fault Tolerance—and we do it using our tear-off tickets instead of public keys.",
    },
    {
      kicker: "How It Works",
      title: "The complete system in one picture",
      body: "Pair your OTP pool onto your phone or a $5 NFC card, burn 1 ticket per transfer, and let 5–1,000 federated vaults verify and record ownership with 0ms instant atomic finality.",
    },
    {
      kicker: "How It Works",
      title: "What happens inside each vault",
      body: "Every vault independently runs 4 instant checks: confirm the ticket isn't torn, XOR-decrypt the command, verify the 200ns Wegman–Carter wax seal, and burn the ticket forever.",
    },
    {
      kicker: "How It Works",
      title: "Safe even on a hostile Wi-Fi router",
      body: "Even a honeypot coffee-shop router with a P = NP supercomputer can't decrypt `1111`, can't flip a bit without shattering the wax seal, and can't replay a burned ticket.",
    },
    {
      kicker: "How It Works",
      title: "Open federation at 1,000-node scale",
      body: "Any credit union, university, HFT desk, or homeowner can join by physically pairing a $200 sealed drive. Across 6 continents and 5 OSes, seizing an entire continent still leaves ~780 honest nodes.",
    },
    {
      kicker: "In Practice",
      title: "How you actually get your OTP codes",
      body: "No in-person visit for daily use: download $10-capped tickets into your iPhone Secure Enclave in 5 seconds. For your house deed, tap a $5 NFC card once at a credit union—while vaults swap $200 10TB drives every 5 years (zero quantum fiber needed).",
    },
    {
      kicker: "In Practice",
      title: "How Visa and Mastercard talk to your bank",
      body: "Visa and participating banks pre-pair their vaults with $200 10TB OTP drives over regular internet. Your phone burns Ticket #412 at the coffee shop, settles in ~200ms, and leaves zero reusable card numbers for hackers to steal.",
    },
    {
      kicker: "In Practice",
      title: "Private text messages between strangers",
      body: "Alice and Bob burn 1MB of vault OTPs; each of 5 vaults sends a random pad that both XOR together (R₁ ⊕ R₂ ⊕ R₃ ⊕ R₄ ⊕ R₅). Even if 4 vaults spy, 1 honest vault guarantees 0 bits leaked.",
    },
    {
      kicker: "In Practice",
      title: "Selling a house with atomic re-keying",
      body: "Transfers settle with 0ms instant finality by default—or with an opt-in 24h lock for family real estate. On settlement, Granny's card is permanently revoked and fresh Shamir v2 shares bind to Elena's own card.",
    },
    {
      kicker: "In Practice",
      title: "Moving $1 billion across 1,000 global nodes",
      body: "You never change the math—you just scale the quorum. Require 3-of-5 executives burning separate hardware cards across 667-of-1,000 global nodes and an optional 72h audit window.",
    },
    {
      kicker: "In Practice",
      title: "What if your OTP card is stolen?",
      body: "The chip's PIN self-wipes after 5 tries, phone tickets cap daily retail spending at $200, and burning 1 of 5 Emergency Kill-Switch OTPs bricks the stolen card across all vaults in 200ms.",
    },
    {
      kicker: "Optional Add-On",
      title: "A zero-custody AI watchtower for Granny",
      body: "The registry works 100% standalone out of the box. For everyday homeowners, an optional sidecar watches the ledger in plain English and offers one-click Emergency Freeze—without ever holding a single OTP key.",
    },
  ];

  // Inject minimalist Keynote modal DOM once
  const backdrop = document.createElement("div");
  backdrop.id = "wtBackdrop";
  backdrop.className = "wt-backdrop";
  backdrop.innerHTML = `
    <div class="wt-modal" role="dialog" aria-modal="true" aria-label="Sovereign Deed Slideshow">
      <div class="wt-top-row">
        <span id="wtKicker" class="wt-kicker"></span>
        <button class="btn-ghost" id="wtCloseBtn" style="padding:4px 10px; font-size:18px; border:none;">✕</button>
      </div>

      <h2 id="wtHeadline" class="wt-headline"></h2>

      <div class="canvas-wrap">
        <canvas id="wtCanvas" height="330"></canvas>
      </div>

      <p id="wtBody" class="wt-body"></p>

      <div class="wt-footer">
        <button id="wtPrevBtn" class="btn-ghost">← Back</button>
        <div class="wt-dots" id="wtDots"></div>
        <button id="wtNextBtn" class="btn-primary">Next →</button>
      </div>
    </div>
  `;
  document.body.appendChild(backdrop);

  function renderSlide() {
    const s = SLIDES[wtStep];
    document.getElementById("wtKicker").textContent = `${s.kicker}  ·  ${wtStep + 1} / ${SLIDES.length}`;
    document.getElementById("wtHeadline").textContent = s.title;
    document.getElementById("wtBody").textContent = s.body;

    document.getElementById("wtDots").innerHTML = SLIDES.map((_, i) =>
      `<button class="wt-dot ${i === wtStep ? "active" : ""}" onclick="window.setWalkthroughStep(${i})" title="Slide ${i + 1}"></button>`
    ).join("");

    document.getElementById("wtPrevBtn").style.visibility = wtStep === 0 ? "hidden" : "visible";
    const nextBtn = document.getElementById("wtNextBtn");
    if (wtStep === SLIDES.length - 1) {
      nextBtn.textContent = "Launch Live Demo →";
      nextBtn.className = "btn-success";
      nextBtn.onclick = closeWalkthroughPopup;
    } else {
      nextBtn.textContent = "Next →";
      nextBtn.className = "btn-primary";
      nextBtn.onclick = () => window.setWalkthroughStep(wtStep + 1);
    }
  }

  function resizeWtCanvas() {
    const c = document.getElementById("wtCanvas");
    if (!c || !c.parentElement) return;
    const w = Math.floor(c.parentElement.getBoundingClientRect().width);
    if (w > 0 && c.width !== w) c.width = w;
  }

  window.setWalkthroughStep = function (idx) {
    wtStep = Math.max(0, Math.min(SLIDES.length - 1, idx));
    wtPhotons = [];
    renderSlide();
  };

  window.openWalkthroughPopup = function (startIdx = 0) {
    wtStep = startIdx;
    wtOpen = true;
    backdrop.classList.add("open");
    renderSlide();
    setTimeout(resizeWtCanvas, 20);
    if (!wtAnimId) wtAnimId = requestAnimationFrame(drawLoop);
  };

  function closeWalkthroughPopup() {
    wtOpen = false;
    backdrop.classList.remove("open");
    if (wtAnimId) { cancelAnimationFrame(wtAnimId); wtAnimId = null; }
  }

  document.getElementById("wtCloseBtn").onclick = closeWalkthroughPopup;
  document.getElementById("wtPrevBtn").onclick = () => window.setWalkthroughStep(wtStep - 1);
  backdrop.addEventListener("click", (e) => { if (e.target === backdrop) closeWalkthroughPopup(); });
  window.addEventListener("resize", () => { if (wtOpen) resizeWtCanvas(); });
  window.addEventListener("keydown", (e) => {
    if (!wtOpen) return;
    if (e.key === "Escape") closeWalkthroughPopup();
    if (e.key === "ArrowRight") window.setWalkthroughStep(wtStep + 1);
    if (e.key === "ArrowLeft") window.setWalkthroughStep(wtStep - 1);
  });

  // ==================== VECTOR HELPERS ====================
  function house(ctx, x, y, sc, col) {
    ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
    ctx.strokeStyle = col; ctx.fillStyle = col + "28"; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -15); ctx.lineTo(17, -2); ctx.lineTo(13, -2); ctx.lineTo(13, 14);
    ctx.lineTo(-13, 14); ctx.lineTo(-13, -2); ctx.lineTo(-17, -2); ctx.closePath();
    ctx.fill(); ctx.stroke(); ctx.fillStyle = col; ctx.fillRect(-4, 3, 8, 11);
    ctx.restore();
  }
  function lock(ctx, x, y, open, col) {
    ctx.save(); ctx.translate(x, y); ctx.strokeStyle = col; ctx.fillStyle = col + "26"; ctx.lineWidth = 2;
    ctx.beginPath();
    if (open) ctx.arc(4, -9, 7, Math.PI, Math.PI * 1.9); else ctx.arc(0, -7, 7, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath(); ctx.roundRect(-11, -7, 22, 18, 4); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  function ticket(ctx, x, y, torn, col) {
    ctx.save(); ctx.translate(x, y); ctx.strokeStyle = col; ctx.fillStyle = col + "24"; ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.roundRect(-16, -9, torn ? 13 : 32, 18, 4); ctx.fill(); ctx.stroke();
    if (torn) { ctx.translate(4, 2); ctx.rotate(0.18); ctx.beginPath(); ctx.roundRect(2, -9, 13, 18, 4); ctx.fill(); ctx.stroke(); }
    else { ctx.fillStyle = col; ctx.font = "bold 8.5px ui-monospace, monospace"; ctx.textAlign = "center"; ctx.fillText("OTP", 0, 3); }
    ctx.restore();
  }
  function shield(ctx, x, y, col) {
    ctx.save(); ctx.translate(x, y); ctx.strokeStyle = col; ctx.fillStyle = col + "26"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(12, -9); ctx.lineTo(10, 4); ctx.lineTo(0, 14); ctx.lineTo(-10, 4); ctx.lineTo(-12, -9); ctx.closePath();
    ctx.fill(); ctx.stroke(); ctx.restore();
  }
  function vault(ctx, x, y, col) {
    ctx.save(); ctx.translate(x, y); ctx.strokeStyle = col; ctx.fillStyle = col + "22"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-14, -14, 28, 28, 5); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }

  function drawLoop(t) {
    if (!wtOpen) return;
    const c = document.getElementById("wtCanvas");
    if (c && c.width > 0) {
      const ctx = c.getContext("2d");
      const W = c.width, H = c.height;
      ctx.clearRect(0, 0, W, H);
      const fns = [
        drawProblemMerged, drawPremise,
        drawQrng, drawOtpXor, drawMac, drawShamirStatic, drawShamirRefresh, drawBft,
        drawSystemMap, drawVaultValidation, drawHoneypotWifi, drawOpenFederation,
        drawGettingOtps, drawVisaToBank, drawPrivateText, drawHouseSale, drawBillionWire, drawStolenCard, drawAgentSidecar,
      ];
      if (fns[wtStep]) fns[wtStep](ctx, W, H, t);
    }
    wtAnimId = requestAnimationFrame(drawLoop);
  }

  // 0: Merged Problem (Public-Key Broken + 100 Same Locks Shatter!)
  function drawProblemMerged(ctx, W, H, t) {
    const cy = H * 0.44, broken = ((t * 0.00042) % 1) > 0.4;
    const hx = W * 0.19, sx = W * 0.51, fx = W * 0.84;

    ctx.fillStyle = "#16213e"; ctx.strokeStyle = broken ? "#ef4444" : "#5b8cff"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(hx - 78, cy - 54, 156, 108, 11); ctx.fill(); ctx.stroke();
    house(ctx, hx - 22, cy - 10, 1.15, broken ? "#ef4444" : "#5b8cff");
    lock(ctx, hx + 30, cy - 8, broken, broken ? "#ef4444" : "#22c55e");
    ctx.fillStyle = "#eef2ff"; ctx.font = "bold 11.5px sans-serif"; ctx.textAlign = "center";
    ctx.fillText("Public-Key Deed", hx, cy + 28);
    ctx.fillStyle = "#94a3b8"; ctx.font = "10px ui-monospace, monospace"; ctx.fillText("ECDSA / Ed25519 / RSA", hx, cy + 44);

    ctx.fillStyle = "rgba(239,68,68,0.16)"; ctx.strokeStyle = "#ef4444"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(sx - 88, cy - 38, 176, 76, 9); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#ef4444"; ctx.font = "bold 11.5px ui-monospace, monospace"; ctx.fillText("QUANTUM / AI / P=NP", sx, cy - 10);
    ctx.fillStyle = "#eef2ff"; ctx.font = "11px sans-serif"; ctx.fillText("1 Skeleton Key →", sx, cy + 8);
    ctx.fillStyle = "#fca5a5"; ctx.font = "bold 10.5px ui-monospace, monospace"; ctx.fillText("CRACKS 1 OR 100 LOCKS!", sx, cy + 26);

    ctx.strokeStyle = "#ef4444"; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(hx + 78, cy); ctx.lineTo(sx - 88, cy);
    if (broken) { ctx.moveTo(sx + 88, cy); ctx.lineTo(fx - 70, cy); }
    ctx.stroke(); ctx.setLineDash([]);

    ctx.fillStyle = broken ? "rgba(239,68,68,0.2)" : "#16213e"; ctx.strokeStyle = broken ? "#ef4444" : "#334b80";
    ctx.beginPath(); ctx.roundRect(fx - 70, cy - 50, 140, 100, 11); ctx.fill(); ctx.stroke();
    house(ctx, fx, cy - 14, 1.0, broken ? "#ef4444" : "#475569");
    ctx.fillStyle = broken ? "#ef4444" : "#94a3b8"; ctx.font = "bold 11px ui-monospace, monospace";
    ctx.fillText(broken ? "STOLEN (BLK #101)" : "Waiting…", fx, cy + 20);
    ctx.fillStyle = "#eef2ff"; ctx.font = "10.5px sans-serif";
    ctx.fillText(broken ? "Valid Forged Sig!" : "Old history intact", fx, cy + 36);

    // Bottom strip showing 100 copies failing together
    ctx.fillStyle = "rgba(239,68,68,0.12)"; ctx.strokeStyle = "#ef4444"; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.roundRect(24, H - 56, W - 48, 36, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fca5a5"; ctx.font = "bold 11px ui-monospace, monospace";
    ctx.fillText("Why '100 same locks' also fails: Lock #1 costs $5M R&D → Locks #2..#100 crack for $0.01 each!", W * 0.5, H - 34);
  }

  // 1: Premise
  function drawPremise(ctx, W, H, t) {
    const p = (t * 0.00035) % 1, exp = Math.floor(p * 100), bx = W * 0.12, bw = W * 0.76;
    ctx.fillStyle = "#f59e0b"; ctx.font = "bold 12px ui-monospace, monospace"; ctx.textAlign = "left";
    ctx.fillText(`ATTACKER COMPUTE SCALING: 10^${exp}× (2x → 4x → SUPERCOMPUTER)`, bx, 72);
    ctx.fillStyle = "#1e293b"; ctx.fillRect(bx, 84, bw, 24);
    ctx.fillStyle = "#f59e0b"; ctx.fillRect(bx, 84, bw * p, 24);

    ctx.fillStyle = "#22c55e";
    ctx.fillText("INFORMATION-THEORETIC SECURITY (OTP + MAC + SHAMIR): 100.00% (0 BITS LOST!)", bx, 166);
    ctx.fillStyle = "#1e293b"; ctx.fillRect(bx, 178, bw, 28);
    ctx.fillStyle = "#22c55e"; ctx.fillRect(bx, 178, bw, 28);
    ctx.fillStyle = "#94a3b8"; ctx.font = "12px sans-serif"; ctx.textAlign = "center";
    ctx.fillText("Extra compute gives ZERO leverage — security rests on physics & distributed consensus.", W * 0.5, H - 30);
  }

  // 2: QRNG 50/50 Splitter + Scale Comparison (Why Two People NEVER Roll the Same Number!)
  function drawQrng(ctx, W, H, t) {
    const splitEnd = W * 0.52;
    const laserX = 44, splitX = splitEnd * 0.56, cy = H * 0.38, detBX = splitEnd - 44, detAY = H - 44;
    if (Math.random() < 0.2) wtPhotons.push({ x: laserX + 24, y: cy, s: "in", bit: Math.random() < 0.5 ? 0 : 1 });

    // Left: Live 50/50 Photon Splitter
    ctx.strokeStyle = "rgba(34,211,238,0.22)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(laserX + 22, cy); ctx.lineTo(detBX - 34, cy); ctx.moveTo(splitX, cy); ctx.lineTo(splitX, detAY - 16); ctx.stroke();

    ctx.fillStyle = "#16213e"; ctx.strokeStyle = "#22d3ee"; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.roundRect(14, cy - 20, 60, 40, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#22d3ee"; ctx.font = "bold 10.5px ui-monospace, monospace"; ctx.textAlign = "center"; ctx.fillText("LASER", 44, cy + 4);

    ctx.strokeStyle = "#a78bfa"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(splitX - 20, cy - 20); ctx.lineTo(splitX + 20, cy + 20); ctx.stroke();
    ctx.fillStyle = "#94a3b8"; ctx.font = "10px ui-monospace, monospace"; ctx.fillText("50/50 MIRROR", splitX, cy - 28);

    ctx.fillStyle = "#16213e"; ctx.strokeStyle = "#22c55e"; ctx.beginPath(); ctx.roundRect(detBX - 34, cy - 18, 68, 36, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#22c55e"; ctx.font = "bold 10.5px ui-monospace, monospace"; ctx.fillText("BIT = 1", detBX, cy + 4);

    ctx.fillStyle = "#16213e"; ctx.strokeStyle = "#a78bfa"; ctx.beginPath(); ctx.roundRect(splitX - 38, detAY - 16, 76, 30, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#a78bfa"; ctx.fillText("BIT = 0", splitX, detAY + 3);

    wtPhotons = wtPhotons.filter(p => {
      if (p.s === "in") { p.x += 4.5; if (p.x >= splitX) { p.x = splitX; p.s = p.bit === 1 ? "r" : "d"; } }
      else if (p.s === "r") { p.x += 4.5; if (p.x >= detBX - 34) return false; }
      else { p.y += 4.5; if (p.y >= detAY - 16) return false; }
      ctx.fillStyle = p.s === "in" ? "#22d3ee" : p.bit === 1 ? "#22c55e" : "#a78bfa";
      ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill();
      return true;
    });

    // Right: How Huge Is a 256-Bit Number? (No Collisions!)
    const rx = W * 0.56, rw = W * 0.41;
    ctx.fillStyle = "#16213e"; ctx.strokeStyle = "#22c55e"; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.roundRect(rx, 24, rw, H - 48, 12); ctx.fill(); ctx.stroke();
    const rcx = rx + rw / 2;

    ctx.fillStyle = "#22d3ee"; ctx.font = "bold 11px ui-monospace, monospace"; ctx.textAlign = "center";
    ctx.fillText("HOW BIG IS 1 QRNG NUMBER?", rcx, 50);

    const rows = [
      { lbl: "All sand on Earth", val: "~10¹⁹", pct: 0.25, col: "#94a3b8" },
      { lbl: "1 QRNG Key (256-bit)", val: "~10⁷⁷", pct: 0.92, col: "#22c55e" },
      { lbl: "Atoms in universe", val: "~10⁸⁰", pct: 1.0, col: "#a78bfa" },
    ];
    rows.forEach((row, i) => {
      const y = 84 + i * 52;
      ctx.fillStyle = "#eef2ff"; ctx.font = "11px sans-serif"; ctx.textAlign = "left";
      ctx.fillText(row.lbl, rx + 16, y);
      ctx.fillStyle = row.col; ctx.font = "bold 11px ui-monospace, monospace"; ctx.textAlign = "right";
      ctx.fillText(row.val, rx + rw - 16, y);
      ctx.fillStyle = "#0b1224"; ctx.fillRect(rx + 16, y + 8, rw - 32, 12);
      ctx.fillStyle = row.col; ctx.fillRect(rx + 16, y + 8, (rw - 32) * row.pct, 12);
    });

    ctx.fillStyle = "#22c55e"; ctx.font = "bold 11px ui-monospace, monospace"; ctx.textAlign = "center";
    ctx.fillText("2 people rolling the same key?", rcx, H - 58);
    ctx.fillStyle = "#cbd5e1"; ctx.font = "11px sans-serif";
    ctx.fillText("Like picking the exact same atom in the universe!", rcx, H - 38);
  }

  // 3: OTP — 10-Year-Old Example (Secret 3 + Pad 7 = Yell "10"!)
  function drawOtpXor(ctx, W, H, t) {
    const cy = H * 0.5, torn = Math.sin(t * 0.004) > 0, bx = [W * 0.16, W * 0.5, W * 0.84];

    // Left: You
    ctx.fillStyle = "#16213e"; ctx.strokeStyle = "#5b8cff"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(bx[0] - 88, cy - 64, 176, 128, 11); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#22d3ee"; ctx.font = "bold 11.5px ui-monospace, monospace"; ctx.textAlign = "center";
    ctx.fillText("YOU (ADD SECRET PAD)", bx[0], cy - 36);
    ctx.fillStyle = "#eef2ff"; ctx.font = "13px ui-monospace, monospace"; ctx.fillText("Secret Msg:   3", bx[0], cy - 6);
    ctx.fillStyle = "#22c55e"; ctx.fillText("+ Random Pad: 7", bx[0], cy + 18);
    ctx.fillStyle = "#f59e0b"; ctx.font = "bold 14px ui-monospace, monospace"; ctx.fillText("Yell Out:   '10'", bx[0], cy + 44);

    ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(bx[0] + 88, cy); ctx.lineTo(bx[1] - 96, cy); ctx.moveTo(bx[1] + 96, cy); ctx.lineTo(bx[2] - 88, cy); ctx.stroke();

    // Middle: Spy hearing "10"
    ctx.fillStyle = "rgba(239,68,68,0.14)"; ctx.strokeStyle = "#ef4444"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(bx[1] - 96, cy - 62, 192, 124, 11); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#ef4444"; ctx.font = "bold 11.5px ui-monospace, monospace"; ctx.fillText("SPY HEARS ONLY: '10'", bx[1], cy - 34);
    ctx.fillStyle = "#cbd5e1"; ctx.font = "12px ui-monospace, monospace";
    ctx.fillText("Is it 8 + 2 = 10 ?", bx[1], cy - 6);
    ctx.fillText("Is it 1 + 9 = 10 ?", bx[1], cy + 14);
    ctx.fillText("Is it 3 + 7 = 10 ?", bx[1], cy + 34);
    ctx.fillStyle = "#fca5a5"; ctx.font = "bold 10.5px ui-monospace, monospace"; ctx.fillText("ALL EQUALLY LIKELY!", bx[1], cy + 54);

    // Right: Friend / Vault
    ctx.fillStyle = "#16213e"; ctx.strokeStyle = "#22c55e"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(bx[2] - 88, cy - 64, 176, 128, 11); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#22c55e"; ctx.font = "bold 11.5px ui-monospace, monospace"; ctx.fillText("FRIEND / VAULT MIRROR", bx[2], cy - 36);
    ctx.fillStyle = "#eef2ff"; ctx.font = "13px ui-monospace, monospace"; ctx.fillText("10 − Pad (7)", bx[2], cy - 6);
    ctx.fillStyle = "#22c55e"; ctx.font = "bold 14px ui-monospace, monospace"; ctx.fillText("= Secret 3 ✓", bx[2], cy + 18);
    ticket(ctx, bx[2], cy + 44, torn, torn ? "#ef4444" : "#22c55e");
  }

  // 4: Wegman-Carter MAC — 10-Year-Old Example (Stamp = 2 * M + 5, spinning lines through 1 dot!)
  function drawMac(ctx, W, H, t) {
    const leftW = W * 0.46, rightX = W * 0.52, rightW = W * 0.45, cy = H * 0.5;

    ctx.fillStyle = "#16213e"; ctx.strokeStyle = "#22d3ee"; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.roundRect(18, 28, leftW - 24, H - 56, 12); ctx.fill(); ctx.stroke();
    const lx = 18 + (leftW - 24) / 2;
    ctx.fillStyle = "#22d3ee"; ctx.font = "bold 11.5px ui-monospace, monospace"; ctx.textAlign = "center";
    ctx.fillText("EXAMPLE: ONE-TIME SECRET STAMP", lx, 58);

    ctx.fillStyle = "#eef2ff"; ctx.font = "12.5px ui-monospace, monospace";
    ctx.fillText("Message #M  =  4  ('Pay Maya')", lx, 98);
    ctx.fillStyle = "#a78bfa";
    ctx.fillText("Secret Line  =  slope 2, shift 5", lx, 126);

    ctx.fillStyle = "rgba(91,140,255,0.2)"; ctx.strokeStyle = "#5b8cff"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(lx - 135, 146, 270, 44, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.font = "bold 13.5px ui-monospace, monospace";
    ctx.fillText("Stamp = 2 × 4 + 5 = 13", lx, 173);

    ctx.fillStyle = "#22c55e"; ctx.font = "bold 11.5px ui-monospace, monospace";
    ctx.fillText("Checked in ~200 nanoseconds ✓", lx, 222);
    ctx.fillStyle = "#f59e0b"; ctx.font = "11px sans-serif";
    ctx.fillText("Then burn (2, 5) forever so nobody sees 2 dots!", lx, 250);

    ctx.fillStyle = "#16213e"; ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.roundRect(rightX, 28, rightW, H - 56, 12); ctx.fill(); ctx.stroke();
    const rx = rightX + rightW / 2;
    ctx.fillStyle = "#f59e0b"; ctx.font = "bold 11.5px ui-monospace, monospace";
    ctx.fillText("WHY A BULLY CAN'T FAKE IT", rx, 58);

    const px = rightX + rightW * 0.36, py = cy + 12, fakeX = rightX + rightW * 0.78;
    for (let k = -2; k <= 2; k++) {
      const slope = Math.sin(t * 0.0014 + k * 0.8) * 0.85;
      ctx.strokeStyle = k === 0 ? "rgba(34,211,238,0.85)" : "rgba(148,163,184,0.22)";
      ctx.lineWidth = k === 0 ? 2.2 : 1.3;
      ctx.beginPath();
      ctx.moveTo(rightX + 24, py - (px - (rightX + 24)) * slope);
      ctx.lineTo(rightX + rightW - 24, py + (rightX + rightW - 24 - px) * slope);
      ctx.stroke();
    }
    ctx.fillStyle = "#22c55e"; ctx.beginPath(); ctx.arc(px, py, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#eef2ff"; ctx.font = "10.5px ui-monospace, monospace"; ctx.fillText("1 Dot: (4, 13)", px, py - 14);

    ctx.strokeStyle = "#ef4444"; ctx.lineWidth = 1.6; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(fakeX, 82); ctx.lineTo(fakeX, H - 72); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = "#ef4444"; ctx.font = "bold 10.5px ui-monospace, monospace"; ctx.fillText("Bully's Fake Msg", fakeX - 10, 96);
    ctx.fillStyle = "#fca5a5"; ctx.font = "11px sans-serif";
    ctx.fillText("Any line fits 1 dot → bully can only blind-guess!", rx, H - 44);
  }

  // 5: Shamir 3-of-5 — 10-Year-Old Example (Locker Code "10" Mixed Into 5 Friends!)
  function drawShamirStatic(ctx, W, H, t) {
    const cy = H * 0.5, sx = W * 0.14, mx = W * 0.5, rx = W * 0.86;
    const combinePhase = ((t * 0.00038) % 1) > 0.45;

    ctx.fillStyle = "#16213e"; ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.roundRect(sx - 68, cy - 52, 136, 104, 11); ctx.fill(); ctx.stroke();
    lock(ctx, sx, cy - 16, false, "#f59e0b");
    ctx.fillStyle = "#f59e0b"; ctx.font = "bold 11.5px ui-monospace, monospace"; ctx.textAlign = "center";
    ctx.fillText("LOCKER CODE", sx, cy + 18);
    ctx.fillStyle = "#fff"; ctx.font = "bold 18px ui-monospace, monospace"; ctx.fillText("10", sx, cy + 40);

    ctx.fillStyle = "#94a3b8"; ctx.font = "bold 10.5px ui-monospace, monospace";
    ctx.fillText("MIXED WITH RANDOM NUMBERS (NOT '1' ON ONE PAPER AND '0' ON ANOTHER!)", mx, 26);

    const friends = [
      { name: "Friend 1 (Zurich)", val: "17", picked: true },
      { name: "Friend 2 (Tokyo)", val: "32", picked: false },
      { name: "Friend 3 (Toronto)", val: "55", picked: true },
      { name: "Friend 4 (Singapore)", val: "86", picked: false },
      { name: "Friend 5 (Virginia)", val: "125", picked: true },
    ];

    friends.forEach((fr, i) => {
      const y = 58 + i * 52, hi = combinePhase && fr.picked;
      ctx.strokeStyle = "rgba(245,158,11,0.3)"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(sx + 68, cy); ctx.lineTo(mx - 108, y); ctx.stroke();
      if (hi) { ctx.strokeStyle = "#22c55e"; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(mx + 108, y); ctx.lineTo(rx - 68, cy); ctx.stroke(); }

      ctx.fillStyle = hi ? "rgba(34,197,94,0.18)" : "#16213e";
      ctx.strokeStyle = hi ? "#22c55e" : "#334b80"; ctx.lineWidth = hi ? 2 : 1.4;
      ctx.beginPath(); ctx.roundRect(mx - 108, y - 17, 216, 34, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#eef2ff"; ctx.font = "11px ui-monospace, monospace";
      ctx.fillText(`${fr.name} holds:  ${fr.val}`, mx, y + 4);
    });

    ctx.fillStyle = combinePhase ? "rgba(34,197,94,0.16)" : "#16213e";
    ctx.strokeStyle = combinePhase ? "#22c55e" : "#ef4444"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(rx - 68, cy - 56, 136, 112, 11); ctx.fill(); ctx.stroke();
    ctx.fillStyle = combinePhase ? "#22c55e" : "#ef4444"; ctx.font = "bold 11px ui-monospace, monospace";
    ctx.fillText(combinePhase ? "ANY 3 TOGETHER:" : "1 OR 2 ALONE:", rx, cy - 22);
    ctx.fillStyle = "#eef2ff"; ctx.font = "11px sans-serif";
    ctx.fillText(combinePhase ? "Random mix cancels!" : "Could be ANY code!", rx, cy + 2);
    ctx.fillStyle = combinePhase ? "#f59e0b" : "#fca5a5"; ctx.font = "bold 15px ui-monospace, monospace";
    ctx.fillText(combinePhase ? "CODE = 10 ✓" : "0 CLUES", rx, cy + 30);
  }

  // 6: Proactive Share Refresh — 10-Year-Old Example (10 + 0 = 10, Jigsaw Puzzle Shuffle!)
  function drawShamirRefresh(ctx, W, H, t) {
    const topY = H * 0.34, botY = H * 0.76, p = (t * 0.00042) % 1;
    ctx.fillStyle = "#22d3ee"; ctx.font = "bold 11px ui-monospace, monospace"; ctx.textAlign = "center";
    ctx.fillText("LOCKER CODE STAYS 10 (10 + 0 = 10) — EVERY FRIEND'S NUMBER CHANGES!", W * 0.5, 28);

    const boxes = [
      { x: W * 0.16, col: "#5b8cff", t: "JANUARY PIECES", l: "17, 32, 55, 86, 125" },
      { x: W * 0.5, col: "#a78bfa", t: "+ ZERO-SUM SHUFFLE", l: "Adds up to 0 at Code 10" },
      { x: W * 0.84, col: "#22c55e", t: "MARCH PIECES", l: "41, 19, 73, 14, 98" },
    ];
    ctx.strokeStyle = "#334b80"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(boxes[0].x + 86, topY); ctx.lineTo(boxes[2].x - 86, topY); ctx.stroke();
    ctx.fillStyle = "#22d3ee";
    ctx.beginPath(); ctx.arc(boxes[0].x + 86 + (boxes[2].x - 86 - (boxes[0].x + 86)) * p, topY, 5, 0, Math.PI * 2); ctx.fill();

    boxes.forEach(b => {
      ctx.fillStyle = "#16213e"; ctx.strokeStyle = b.col; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.roundRect(b.x - 88, topY - 32, 176, 64, 9); ctx.fill(); ctx.stroke();
      ctx.fillStyle = b.col; ctx.font = "bold 11px ui-monospace, monospace"; ctx.fillText(b.t, b.x, topY - 6);
      ctx.fillStyle = "#eef2ff"; ctx.font = "11px ui-monospace, monospace"; ctx.fillText(b.l, b.x, topY + 16);
    });

    ctx.fillStyle = "rgba(239,68,68,0.14)"; ctx.strokeStyle = "#ef4444"; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.roundRect(W * 0.08, botY - 38, W * 0.84, 76, 11); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#ef4444"; ctx.font = "bold 11.5px ui-monospace, monospace";
    ctx.fillText("LIKE MIXING TWO DIFFERENT JIGSAW PUZZLES:", W * 0.5, botY - 12);
    ctx.fillStyle = "#eef2ff"; ctx.font = "12px ui-monospace, monospace";
    ctx.fillText("[Stolen Jan: 17]  +  [Stolen Mar: 19]  +  [Stolen Apr: 62]   =   WON'T FIT ✗", W * 0.5, botY + 14);
  }

  // 7: Byzantine Fault Tolerance — 10-Year-Old Example (5 Kids in 5 Rooms, 1 Is a Liar!)
  function drawBft(ctx, W, H, t) {
    const cx = W * 0.34, cy = H * 0.53, r = Math.min(W * 0.21, H * 0.34);
    const pts = ["Room 1", "Room 2", "Room 3", "Room 4", "Room 5"].map((name, i) => {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      return { name, liar: i === 1, x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r };
    });

    for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) {
      const bad = pts[i].liar || pts[j].liar;
      ctx.strokeStyle = bad ? "rgba(239,68,68,0.28)" : "rgba(34,197,94,0.35)"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(pts[i].x, pts[i].y); ctx.lineTo(pts[j].x, pts[j].y); ctx.stroke();
      const p = ((t * 0.00055) + i * 0.19 + j * 0.23) % 1;
      ctx.fillStyle = bad ? "#ef4444" : "#22c55e";
      ctx.beginPath(); ctx.arc(pts[i].x + (pts[j].x - pts[i].x) * p, pts[i].y + (pts[j].y - pts[i].y) * p, 2.6, 0, Math.PI * 2); ctx.fill();
    }

    pts.forEach(n => {
      ctx.fillStyle = n.liar ? "rgba(239,68,68,0.24)" : "#16213e";
      ctx.strokeStyle = n.liar ? "#ef4444" : "#22c55e"; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(n.x, n.y, 27, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#eef2ff"; ctx.font = "bold 10px sans-serif"; ctx.textAlign = "center"; ctx.fillText(n.name, n.x, n.y - 2);
      ctx.fillStyle = n.liar ? "#ef4444" : "#22c55e"; ctx.font = "bold 9px ui-monospace, monospace";
      ctx.fillText(n.liar ? "LIAR!" : "HONEST", n.x, n.y + 12);
    });

    const rx = W * 0.76;
    ctx.fillStyle = "#16213e"; ctx.strokeStyle = "#22c55e"; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.roundRect(rx - 148, cy - 92, 296, 184, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#22d3ee"; ctx.font = "bold 11.5px ui-monospace, monospace"; ctx.textAlign = "center";
    ctx.fillText("5 KIDS VOTING — 1 IS A LIAR", rx, cy - 62);
    ctx.fillStyle = "#eef2ff"; ctx.font = "11.5px sans-serif";
    ctx.fillText("'Did you trade your bike to Maya?'", rx, cy - 36);
    ctx.fillStyle = "#22c55e"; ctx.font = "bold 12px ui-monospace, monospace";
    ctx.fillText("✓ 4 Honest Kids: 'YES!'", rx, cy - 6);
    ctx.fillStyle = "#ef4444";
    ctx.fillText("✗ 1 Liar (Room 2): 'NO!'", rx, cy + 20);
    ctx.fillStyle = "#f59e0b"; ctx.font = "bold 11.5px ui-monospace, monospace";
    ctx.fillText("4 OUT OF 5 AGREE → TRUTH WINS!", rx, cy + 54);
    ctx.fillStyle = "#94a3b8"; ctx.font = "10.5px sans-serif";
    ctx.fillText("In tech, surviving liars = BFT Consensus", rx, cy + 74);
  }

  // 8: System Map
  function drawSystemMap(ctx, W, H, t) {
    const topY = H * 0.36, botY = H * 0.78;
    const nodes = [
      { x: W * 0.13, y: topY, title: "1. Pair OTPs", sub: "Phone or $5 Card", col: "#a78bfa" },
      { x: W * 0.38, y: topY, title: "2. Burn 1 OTP", sub: "XOR + 200ns MAC", col: "#22d3ee" },
      { x: W * 0.63, y: topY, title: "3. 5–1k Vaults", sub: "Shamir + IT-BFT", col: "#22c55e" },
      { x: W * 0.87, y: topY, title: "4. Chained Ledger", sub: "0ms Finality ✓", col: "#5b8cff" },
    ];
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = "#334b80"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(nodes[i].x + 62, topY); ctx.lineTo(nodes[i + 1].x - 62, topY); ctx.stroke();
      const p = ((t * 0.0005) + i * 0.33) % 1;
      ctx.fillStyle = nodes[i].col; ctx.beginPath(); ctx.arc(nodes[i].x + 62 + (nodes[i + 1].x - 62 - (nodes[i].x + 62)) * p, topY, 4.5, 0, Math.PI * 2); ctx.fill();
    }
    nodes.forEach(n => {
      ctx.fillStyle = "#16213e"; ctx.strokeStyle = n.col; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.roundRect(n.x - 62, n.y - 30, 124, 60, 9); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#eef2ff"; ctx.font = "bold 11.5px sans-serif"; ctx.textAlign = "center"; ctx.fillText(n.title, n.x, n.y - 4);
      ctx.fillStyle = "#94a3b8"; ctx.font = "10.5px ui-monospace, monospace"; ctx.fillText(n.sub, n.x, n.y + 14);
    });
    const ax = W * 0.63;
    ctx.strokeStyle = "#22d3ee"; ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(ax, topY + 30); ctx.lineTo(ax, botY - 24); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = "rgba(34,197,94,0.12)"; ctx.strokeStyle = "#22c55e";
    ctx.beginPath(); ctx.roundRect(ax - 155, botY - 24, 310, 48, 9); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#eef2ff"; ctx.font = "bold 12px sans-serif"; ctx.fillText("5. Optional Detached Watchtower (Granny AI)", ax, botY - 2);
    ctx.fillStyle = "#22d3ee"; ctx.font = "10.5px ui-monospace, monospace"; ctx.fillText("Zero Keys · Plain English · Opt-In 24h Lock", ax, botY + 14);
  }

  // 9: Inside Vault 4-Step Check
  function drawVaultValidation(ctx, W, H, t) {
    const cy = H * 0.52, act = Math.floor((t * 0.0007) % 4);
    const st = [
      { x: W * 0.13, t: "1. TORN CHECK", l1: "OTP #k spent?", l2: "Fresh → Pass", col: "#f59e0b" },
      { x: W * 0.38, t: "2. XOR DECRYPT", l1: "Cipher XOR pad", l2: "Reads Command", col: "#22d3ee" },
      { x: W * 0.63, t: "3. WAX SEAL", l1: "200ns MAC Check", l2: "Exact Match!", col: "#5b8cff" },
      { x: W * 0.87, t: "4. BURN & VOTE", l1: "Delete #k!", l2: "Vote YES (4/5)", col: "#22c55e" },
    ];
    ctx.strokeStyle = "#334b80"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(st[0].x, cy); ctx.lineTo(st[3].x, cy); ctx.stroke();
    st.forEach((s, i) => {
      const hi = i === act, bw = Math.min(156, W * 0.21), bh = 96;
      ctx.fillStyle = hi ? "rgba(34,211,238,0.14)" : "#16213e";
      ctx.strokeStyle = hi ? s.col : "#25355e"; ctx.lineWidth = hi ? 2.4 : 1.5;
      ctx.beginPath(); ctx.roundRect(s.x - bw / 2, cy - bh / 2, bw, bh, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = s.col; ctx.font = "bold 11px ui-monospace, monospace"; ctx.textAlign = "center"; ctx.fillText(s.t, s.x, cy - 18);
      ctx.fillStyle = "#eef2ff"; ctx.font = "11px ui-monospace, monospace"; ctx.fillText(s.l1, s.x, cy + 6);
      ctx.fillStyle = "#94a3b8"; ctx.font = "11px sans-serif"; ctx.fillText(s.l2, s.x, cy + 26);
    });
  }

  // 10: Honeypot Wi-Fi
  function drawHoneypotWifi(ctx, W, H, t) {
    const cy = H * 0.5, p = (t * 0.0005) % 1, ux = W * 0.15, rx = W * 0.5, vx = W * 0.85;
    ctx.strokeStyle = "#334b80"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ux + 62, cy); ctx.lineTo(vx - 62, cy); ctx.stroke();
    ctx.fillStyle = "#22d3ee"; ctx.beginPath(); ctx.arc(ux + 62 + (vx - 62 - (ux + 62)) * p, cy, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#16213e"; ctx.strokeStyle = "#22c55e"; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.roundRect(ux - 62, cy - 42, 124, 84, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#eef2ff"; ctx.font = "bold 11.5px sans-serif"; ctx.textAlign = "center"; ctx.fillText("Your Phone", ux, cy - 10);
    ctx.fillStyle = "#22c55e"; ctx.font = "10.5px ui-monospace, monospace"; ctx.fillText("Sends: 1111", ux, cy + 10); ctx.fillText("+ MAC Seal", ux, cy + 26);
    ctx.fillStyle = "rgba(239,68,68,0.16)"; ctx.strokeStyle = "#ef4444"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(rx - 95, cy - 52, 190, 104, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#ef4444"; ctx.font = "bold 11.5px ui-monospace, monospace"; ctx.fillText("EVIL HONEYPOT WI-FI", rx, cy - 24);
    ctx.fillStyle = "#fca5a5"; ctx.font = "11px sans-serif";
    ctx.fillText("1. Decrypt 1111? IMPOSSIBLE", rx, cy); ctx.fillText("2. Flip bit? MAC SHATTERS!", rx, cy + 20); ctx.fillText("3. Replay? OTP BURNED!", rx, cy + 40);
    ctx.fillStyle = "#16213e"; ctx.strokeStyle = "#5b8cff"; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.roundRect(vx - 62, cy - 42, 124, 84, 10); ctx.fill(); ctx.stroke();
    vault(ctx, vx, cy - 10, "#5b8cff");
    ctx.fillStyle = "#22c55e"; ctx.font = "bold 10.5px ui-monospace, monospace"; ctx.fillText("100% SAFE ✓", vx, cy + 26);
  }

  // 11: Open Federation & 1,000 Nodes
  function drawOpenFederation(ctx, W, H) {
    const ops = [
      { x: W * 0.18, y: 74, title: "Credit Unions", sub: "NFC Onboarding", col: "#22c55e" },
      { x: W * 0.5, y: 74, title: "Banks & HFT Desks", sub: "Pair $200 Drive", col: "#5b8cff" },
      { x: W * 0.82, y: 74, title: "Universities / Home", sub: "Open Federation", col: "#a78bfa" },
    ];
    ops.forEach(o => {
      ctx.fillStyle = "#16213e"; ctx.strokeStyle = o.col; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.roundRect(o.x - 90, o.y - 32, 180, 64, 9); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#eef2ff"; ctx.font = "bold 12px sans-serif"; ctx.textAlign = "center"; ctx.fillText(o.title, o.x, o.y - 4);
      ctx.fillStyle = "#94a3b8"; ctx.font = "10.5px ui-monospace, monospace"; ctx.fillText(o.sub, o.x, o.y + 15);
    });
    ctx.fillStyle = "#16213e"; ctx.strokeStyle = "#22d3ee"; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.roundRect(W * 0.1, 134, W * 0.8, 126, 11); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#22d3ee"; ctx.font = "bold 12px ui-monospace, monospace"; ctx.textAlign = "center";
    ctx.fillText("1,000 GLOBAL NODES · 6 CONTINENTS · 5 OS FAMILIES (QUORUM = 667)", W * 0.5, 162);
    ctx.fillStyle = "#22c55e"; ctx.font = "12px ui-monospace, monospace";
    ctx.fillText("• Seize All North America (220 nodes) → 780 Honest Remain ✓", W * 0.5, 192);
    ctx.fillText("• AI Zero-Day on All Linux (200 nodes) → 800 Honest Remain ✓", W * 0.5, 216);
    ctx.fillStyle = "#f59e0b";
    ctx.fillText("• Black Swan (376 nodes) → Fail-Safe Halt, 0 Shamir Bits Leaked (< 501)!", W * 0.5, 240);
  }

  // 12: Spec Q&A #1 — How Do You Actually Get the OTP Codes? (3 Clear Tiers!)
  function drawGettingOtps(ctx, W, H, t) {
    const cols = [
      { x: W * 0.17, col: "#22d3ee", title: "1. EVERYDAY (ONLINE)", badge: "NO IN-PERSON TRIP", lines: ["Download via PQ-TLS", "to iPhone Secure Enclave", "$10-capped tickets", "(Max $200/day · 5 sec)"] },
      { x: W * 0.5, col: "#22c55e", title: "2. DEEDS (IN PERSON)", badge: "1× PHYSICAL NFC TAP", lines: ["6-inch tap at Credit Union", "onto $5 NFC Hardware Card", "1GB = 4M lifetime tickets", "(Never touches open web!)"] },
      { x: W * 0.83, col: "#a78bfa", title: "3. BETWEEN VAULTS", badge: "$200 10TB DRIVE", lines: ["Vaults swap sealed drives", "once every 5–10 years", "~40 Billion votes / drive", "(Zero QKD fiber needed!)"] },
    ];
    const pulse = Math.floor((t * 0.0005) % 3);
    cols.forEach((c, i) => {
      const hi = i === pulse;
      const bw = Math.min(265, W * 0.3), bh = 225;
      ctx.fillStyle = hi ? "rgba(91,140,255,0.14)" : "#16213e";
      ctx.strokeStyle = hi ? c.col : "#25355e"; ctx.lineWidth = hi ? 2.2 : 1.5;
      ctx.beginPath(); ctx.roundRect(c.x - bw / 2, 34, bw, bh, 11); ctx.fill(); ctx.stroke();
      ctx.fillStyle = c.col; ctx.font = "bold 11.5px ui-monospace, monospace"; ctx.textAlign = "center";
      ctx.fillText(c.title, c.x, 62);
      ctx.fillStyle = c.col + "28"; ctx.beginPath(); ctx.roundRect(c.x - 86, 74, 172, 24, 99); ctx.fill();
      ctx.fillStyle = c.col; ctx.font = "bold 10px ui-monospace, monospace"; ctx.fillText(c.badge, c.x, 90);
      ctx.fillStyle = "#eef2ff"; ctx.font = "11.5px sans-serif";
      c.lines.forEach((ln, li) => ctx.fillText(ln, c.x, 128 + li * 26));
    });
  }

  // 13: Spec Q&A #2 — How Does Visa / Mastercard Talk to Your Bank?
  function drawVisaToBank(ctx, W, H, t) {
    const cy = H * 0.46, p = (t * 0.00045) % 1;
    const xs = [W * 0.12, W * 0.37, W * 0.63, W * 0.88];
    const nodes = [
      { x: xs[0], title: "You (iPhone)", sub: "Burns Ticket #412", col: "#22c55e" },
      { x: xs[1], title: "Coffee Shop", sub: "No Card # Seen!", col: "#5b8cff" },
      { x: xs[2], title: "Visa Vaults", sub: "$200 OTP Drive Pipe", col: "#22d3ee" },
      { x: xs[3], title: "Your Bank Vault", sub: "200ns MAC → OK ✓", col: "#a78bfa" },
    ];

    // Forward & Return tracks
    ctx.strokeStyle = "#22c55e"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(xs[0] + 58, cy - 12); ctx.lineTo(xs[3] - 58, cy - 12); ctx.stroke();
    ctx.strokeStyle = "#22d3ee"; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(xs[3] - 58, cy + 16); ctx.lineTo(xs[1] + 58, cy + 16); ctx.stroke(); ctx.setLineDash([]);

    // Packet moving forward then APPROVED receipt returning
    if (p < 0.6) {
      const fp = p / 0.6;
      ctx.fillStyle = "#22c55e";
      ctx.beginPath(); ctx.arc(xs[0] + 58 + (xs[3] - 58 - (xs[0] + 58)) * fp, cy - 12, 5.5, 0, Math.PI * 2); ctx.fill();
    } else {
      const rp = (p - 0.6) / 0.4;
      ctx.fillStyle = "#22d3ee";
      ctx.beginPath(); ctx.arc(xs[3] - 58 - (xs[3] - 58 - (xs[1] + 58)) * rp, cy + 16, 5.5, 0, Math.PI * 2); ctx.fill();
    }

    nodes.forEach(n => {
      ctx.fillStyle = "#16213e"; ctx.strokeStyle = n.col; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.roundRect(n.x - 58, cy - 42, 116, 84, 9); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#eef2ff"; ctx.font = "bold 11.5px sans-serif"; ctx.textAlign = "center"; ctx.fillText(n.title, n.x, cy - 8);
      ctx.fillStyle = n.col; ctx.font = "10px ui-monospace, monospace"; ctx.fillText(n.sub, n.x, cy + 14);
    });

    ctx.fillStyle = "#22d3ee"; ctx.font = "bold 11px ui-monospace, monospace"; ctx.textAlign = "center";
    ctx.fillText("HOW VISA TALKS TO YOUR BANK: Pre-paired $200 10TB OTP Drives over regular TCP/IP!", W * 0.5, 32);
    ctx.fillStyle = "#22c55e";
    ctx.fillText("Total settlement: ~200ms · 200 parallel 5-vault shards = 65k+ TPS · Merchant breach steals ZERO card numbers!", W * 0.5, H - 22);
  }

  // 14: Private Text (~100ms, 5-Way XOR)
  function drawPrivateText(ctx, W, H, t) {
    const cy = H * 0.5, p = (t * 0.00075) % 1, ax = W * 0.15, vx = W * 0.5, bx = W * 0.85;
    ctx.fillStyle = "#16213e"; ctx.strokeStyle = "#22d3ee"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(ax - 64, cy - 42, 128, 84, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#eef2ff"; ctx.font = "bold 12px sans-serif"; ctx.textAlign = "center"; ctx.fillText("Alice's Phone", ax, cy - 10);
    ctx.fillStyle = "#22d3ee"; ctx.font = "10px ui-monospace, monospace"; ctx.fillText("R₁⊕R₂⊕R₃⊕R₄⊕R₅", ax, cy + 14);
    for (let i = 0; i < 5; i++) {
      const y = 40 + i * 50, spy = i < 4;
      ctx.fillStyle = spy ? "rgba(245,158,11,0.12)" : "rgba(34,197,94,0.18)";
      ctx.strokeStyle = spy ? "#f59e0b" : "#22c55e"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(vx - 92, y - 14, 184, 28, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#eef2ff"; ctx.font = "10px ui-monospace, monospace";
      ctx.fillText(spy ? `Vault #${i + 1} (SPYING): sends R${i + 1}` : `Vault #5 (HONEST): sends R₅ ✓`, vx, y + 3);
      ctx.fillStyle = "#22d3ee";
      ctx.beginPath(); ctx.arc(vx - 92 - (vx - 92 - (ax + 64)) * p, y + (cy - y) * p, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(vx + 92 + (bx - 64 - (vx + 92)) * p, y + (cy - y) * p, 3.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "#16213e"; ctx.strokeStyle = "#22d3ee"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(bx - 64, cy - 42, 128, 84, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#eef2ff"; ctx.font = "bold 12px sans-serif"; ctx.fillText("Bob's Phone", bx, cy - 10);
    ctx.fillStyle = "#22c55e"; ctx.font = "10px ui-monospace, monospace"; ctx.fillText("SAME CHAT PAD ✓", bx, cy + 14);
    ctx.fillStyle = "#22c55e"; ctx.font = "bold 11px ui-monospace, monospace";
    ctx.fillText("Even if 4 of 5 vaults spy, 1 honest vault (R₅) guarantees 0 bits leaked! (~100ms)", W * 0.5, H - 14);
  }

  // 15: $850k House Sale (0ms Default + Opt-In 24h Lock)
  function drawHouseSale(ctx, W, H, t) {
    const cy = H * 0.48, p = (t * 0.00035) % 1, gx = W * 0.15, vx = W * 0.5, ex = W * 0.85, rev = p > 0.62;
    ctx.fillStyle = rev ? "rgba(239,68,68,0.12)" : "#16213e"; ctx.strokeStyle = rev ? "#ef4444" : "#5b8cff"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(gx - 66, cy - 48, 132, 96, 10); ctx.fill(); ctx.stroke();
    house(ctx, gx, cy - 18, 0.85, rev ? "#475569" : "#5b8cff");
    ctx.fillStyle = "#eef2ff"; ctx.font = "bold 11.5px sans-serif"; ctx.textAlign = "center"; ctx.fillText("Granny (Seller)", gx, cy + 12);
    ctx.fillStyle = rev ? "#ef4444" : "#22c55e"; ctx.font = "bold 10.5px ui-monospace, monospace"; ctx.fillText(rev ? "REVOKED (0%)" : "BURNS OTP #0", gx, cy + 32);

    ctx.fillStyle = "#16213e"; ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(vx - 104, cy - 52, 208, 104, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#f59e0b"; ctx.font = "bold 11px ui-monospace, monospace"; ctx.fillText("0ms DEFAULT · OPT-IN 24H LOCK", vx, cy - 22);
    ctx.fillStyle = "#eef2ff"; ctx.font = "11px sans-serif"; ctx.fillText("1. Verify ~200ns MACs (4/5)", vx, cy + 2);
    ctx.fillText("2. Instant Atomic Finality (HFT)", vx, cy + 20);
    ctx.fillStyle = "#22c55e"; ctx.fillText("3. Opt-In 24h Lock + Shamir v2", vx, cy + 38);

    ctx.fillStyle = rev ? "rgba(34,197,94,0.16)" : "#16213e"; ctx.strokeStyle = rev ? "#22c55e" : "#334b80"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(ex - 66, cy - 48, 132, 96, 10); ctx.fill(); ctx.stroke();
    house(ctx, ex, cy - 18, 0.85, rev ? "#22c55e" : "#475569");
    ctx.fillStyle = "#eef2ff"; ctx.font = "bold 11.5px sans-serif"; ctx.fillText("Elena (Own Card)", ex, cy + 12);
    ctx.fillStyle = rev ? "#22c55e" : "#94a3b8"; ctx.font = "bold 10.5px ui-monospace, monospace"; ctx.fillText(rev ? "NEW OWNER (v2)" : "ATOMIC HANDOFF", ex, cy + 32);
  }

  // 16: $1B Wire
  function drawBillionWire(ctx, W, H, t) {
    const cy = H * 0.48, p = (t * 0.0003) % 1, lx = W * 0.18, mx = W * 0.52, rx = W * 0.85;
    ctx.fillStyle = "#16213e"; ctx.strokeStyle = "#a78bfa"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(lx - 82, cy - 56, 164, 112, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#a78bfa"; ctx.font = "bold 11.5px ui-monospace, monospace"; ctx.textAlign = "center"; ctx.fillText("3-OF-5 EXECUTIVES", lx, cy - 28);
    ctx.fillStyle = "#eef2ff"; ctx.font = "11px sans-serif";
    ctx.fillText("CEO Card: OTP Burned ✓", lx, cy - 4); ctx.fillText("CFO Card: OTP Burned ✓", lx, cy + 16); ctx.fillText("GC  Card: OTP Burned ✓", lx, cy + 36);
    ctx.strokeStyle = "#a78bfa"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(lx + 82, cy); ctx.lineTo(mx - 95, cy); ctx.moveTo(mx + 95, cy); ctx.lineTo(rx - 66, cy); ctx.stroke();
    ctx.fillStyle = "#a78bfa"; ctx.beginPath(); ctx.arc(lx + 82 + (rx - 66 - (lx + 82)) * p, cy, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#16213e"; ctx.strokeStyle = "#22d3ee"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(mx - 95, cy - 56, 190, 112, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#22d3ee"; ctx.font = "bold 11.5px ui-monospace, monospace"; ctx.fillText("1,000 GLOBAL NODES", mx, cy - 26);
    ctx.fillStyle = "#eef2ff"; ctx.font = "11px sans-serif";
    ctx.fillText("667/1,000 IT-BFT Quorum", mx, cy - 2); ctx.fillText("6 Continents · 5 OSes", mx, cy + 18);
    ctx.fillStyle = "#f59e0b"; ctx.fillText("Optional 72h Audit Window", mx, cy + 38);
    ctx.fillStyle = "rgba(34,197,94,0.16)"; ctx.strokeStyle = "#22c55e"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(rx - 66, cy - 44, 132, 88, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#22c55e"; ctx.font = "bold 13px ui-monospace, monospace"; ctx.fillText("$1,000,000,000", rx, cy - 4);
    ctx.fillStyle = "#eef2ff"; ctx.font = "11px sans-serif"; ctx.fillText("Settled Safely ✓", rx, cy + 18);
  }

  // 17: Stolen OTP Card
  function drawStolenCard(ctx, W, H, t) {
    const cy = H * 0.5, killed = ((t * 0.00045) % 1) > 0.45, tx = W * 0.18, px = W * 0.5, vx = W * 0.84;
    ctx.fillStyle = "rgba(239,68,68,0.16)"; ctx.strokeStyle = "#ef4444"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(tx - 80, cy - 54, 160, 108, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#ef4444"; ctx.font = "bold 11.5px ui-monospace, monospace"; ctx.textAlign = "center"; ctx.fillText("THIEF + STOLEN CARD", tx, cy - 26);
    lock(ctx, tx, cy + 2, false, "#ef4444");
    ctx.fillStyle = "#fca5a5"; ctx.font = "10.5px sans-serif"; ctx.fillText("PIN wipes chip after 5 tries!", tx, cy + 38);

    ctx.fillStyle = "#16213e"; ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(px - 92, cy - 54, 184, 108, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#f59e0b"; ctx.font = "bold 11.5px ui-monospace, monospace"; ctx.fillText("KILL-SWITCH ON PHONE", px, cy - 26);
    ctx.fillStyle = "#eef2ff"; ctx.font = "11px sans-serif"; ctx.fillText("5 Emergency Kill-Switch OTPs", px, cy - 4);
    ticket(ctx, px, cy + 22, killed, killed ? "#ef4444" : "#f59e0b");

    ctx.strokeStyle = "#ef4444"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(px + 92, cy); ctx.lineTo(vx - 72, cy); ctx.stroke();

    ctx.fillStyle = killed ? "rgba(34,197,94,0.16)" : "#16213e"; ctx.strokeStyle = killed ? "#22c55e" : "#334b80"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(vx - 72, cy - 50, 144, 100, 10); ctx.fill(); ctx.stroke();
    shield(ctx, vx, cy - 16, killed ? "#22c55e" : "#5b8cff");
    ctx.fillStyle = killed ? "#22c55e" : "#94a3b8"; ctx.font = "bold 11px ui-monospace, monospace";
    ctx.fillText(killed ? "CARD REVOKED!" : "Listening…", vx, cy + 16);
    ctx.fillStyle = "#eef2ff"; ctx.font = "10.5px sans-serif"; ctx.fillText(killed ? "Bricked in 200ms ✓" : "$200/day phone cap", vx, cy + 34);
  }

  // 18: Optional Detached Agent
  function drawAgentSidecar(ctx, W, H, t) {
    const cy = H * 0.5, rx = W * 0.27, ax = W * 0.73, pulse = 0.5 + 0.5 * Math.sin(t * 0.005);
    ctx.fillStyle = "#16213e"; ctx.strokeStyle = "#5b8cff"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(rx - 110, cy - 64, 220, 128, 11); ctx.fill(); ctx.stroke();
    vault(ctx, rx, cy - 30, "#5b8cff");
    ctx.fillStyle = "#eef2ff"; ctx.font = "bold 13px sans-serif"; ctx.textAlign = "center"; ctx.fillText("Core Property Vaults", rx, cy + 4);
    ctx.fillStyle = "#22c55e"; ctx.font = "10.5px ui-monospace, monospace"; ctx.fillText("100% Standalone Out-of-Box", rx, cy + 24);
    ctx.fillStyle = "#94a3b8"; ctx.font = "10.5px sans-serif"; ctx.fillText("0ms Finality · Shamir · Ledger", rx, cy + 42);
    ctx.strokeStyle = "#22d3ee"; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.moveTo(rx + 110, cy); ctx.lineTo(ax - 110, cy); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = "#22d3ee"; ctx.font = "bold 10.5px ui-monospace, monospace";
    ctx.fillText("CAMERA FEED ONLY", W * 0.5, cy - 12); ctx.fillText("(ZERO KEYS)", W * 0.5, cy + 18);
    ctx.fillStyle = `rgba(34,197,94,${0.08 + 0.08 * pulse})`; ctx.strokeStyle = "#22c55e"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(ax - 110, cy - 64, 220, 128, 11); ctx.fill(); ctx.stroke();
    shield(ctx, ax, cy - 30, "#22c55e");
    ctx.fillStyle = "#eef2ff"; ctx.font = "bold 13px sans-serif"; ctx.fillText("Granny Guardian Agent", ax, cy + 4);
    ctx.fillStyle = "#22d3ee"; ctx.font = "10.5px ui-monospace, monospace"; ctx.fillText("Optional Detached Sidecar", ax, cy + 24);
    ctx.fillStyle = "#94a3b8"; ctx.font = "10.5px sans-serif"; ctx.fillText("Plain-English Alerts & Freeze", ax, cy + 42);
  }
})();
