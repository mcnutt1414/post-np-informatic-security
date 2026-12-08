# Post-NP Informatic Security

> **An Open Research Specification & Reference Simulation for Information-Theoretic Property Rights, Payments, and Messaging**

[![Status: Research Prototype](https://img.shields.io/badge/status-open%20research%20prototype-22d3ee.svg)]()
[![Dependencies: Zero](https://img.shields.io/badge/dependencies-zero-22c55e.svg)]()

---

## Abstract & Public-Good Mission

Every mainstream digital ownership system today—Bitcoin, Ethereum, Solana, TLS/HTTPS, and banking rails—relies on **asymmetric computational hardness** (`ECDSA`, `Ed25519`, `RSA`, Proof-of-Work). All of these systems share a single hidden dependency: that no future quantum computer, AI cryptanalytic breakthrough, or complexity collapse (`P = NP`, Impagliazzo's *Algorithmica*) ever makes inverting one-way functions practical.

This project is an **open research proposal and interactive reference simulation** shared freely for the public good. Its goal is to explore and demonstrate what digital property rights, high-frequency tokenized markets, private messaging, and consumer custody look like when built strictly on **Information-Theoretic Security (Unconditional Security)**—primitives proven secure by probability and physics rather than computational hardness.

### Read the Research Docs
* **[Research White Paper (`docs/WHITEPAPER.md`)](docs/WHITEPAPER.md)** — Full component-by-component proofs, micro-scale everyday UX (no peer-to-peer drive swaps), macro-scale 1,000-node federated decentralization, and Blockchain vs. Visa comparison. Also available interactively at `/whitepaper` when running the demo.
* **[Plain-English Explainer & NotebookLM Source Pack (`docs/explainer-source-pack.md`)](docs/explainer-source-pack.md)** — Zero-jargon overview designed to upload directly into NotebookLM (for Video/Audio Overviews) plus optional Veo/Flow B-roll shot prompts.

---

## Core Architecture (3 Modular Repositories)

To enforce strict separation of concerns, this umbrella repository composes three independent repositories via Git submodules:

| Submodule | Standalone Repository | Role |
| :--- | :--- | :--- |
| `packages/core` | [mcnutt1414/post-np-core](https://github.com/mcnutt1414/post-np-core) | Pure information-theoretic primitives (`GF(2¹²⁷ − 1)`, per-node One-Time Pads, ~200ns Wegman–Carter MACs, 3-of-5 Shamir Secret Sharing + Proactive Refresh, Federated IT-BFT, Session Login ID-OTPs, 1,000-node simulator) + [PROPOSAL.md](https://github.com/mcnutt1414/post-np-core/blob/main/PROPOSAL.md). |
| `packages/agent` | [mcnutt1414/post-np-agent](https://github.com/mcnutt1414/post-np-agent) | Optional, **detached zero-custody** Personal Security Agent ("Granny Guardian") watchtower sidecar—translates telemetry into plain English and triggers emergency freezes without ever holding OTP keys. |
| `packages/demo` | [mcnutt1414/post-np-demo](https://github.com/mcnutt1414/post-np-demo) | Interactive 7-page web application, 19-slide minimalist visual walkthrough, Live 100-OTP Codebook inspector, and 1,000-node global attack simulator. |

---

## How the Protocol Works (Summary)

1. **Per-Node Independent OTP Pools (No Correlated Key Leaks):**
   Each user holds **5 mathematically independent 100-OTP pools** (one unique pool per custodian vault). Every command is **OTP-XOR encrypted** and authenticated with a **Wegman–Carter universal-hash MAC** over $\text{GF}(2^{127} - 1)$ ($\sim 200\text{ns}$ verification, 100x–500x faster than Ed25519; $2^{-127}$ online blind-guess bound), then permanently burned.
2. **Session Login Ceremony (Identification OTP → Ephemeral Session Batch):**
   At login, a user burns **1 Master Identification OTP** (verified via 4-of-5 IT-BFT) to mint a fresh batch of **25 ephemeral session codes** so their long-term Master Card can stay offline for the rest of the session.
   * *Shannon-Law Transparency:* Under strict `P = NP`, delivering $N$ bytes of fresh session codes over an untrusted network must consume $N$ bytes of pre-shared master pad (via 5-way XOR $R_1 \oplus \dots \oplus R_5$ so even 4 spying vaults learn 0 bits); in today's PQ-TLS mode, 1 Identification OTP authenticates and provisions the ephemeral batch.
3. **Shamir 3-of-5 Custody + Proactive Share Refresh:**
   Each deed's authorization secret is interwoven across 5 independent vaults (`Zurich`, `Tokyo`, `Toronto`, `Singapore`, `Virginia`). Zero-sum share refreshes (`Secret + 0 = Secret`) rotate every vault's share so slow attackers cannot mix old and new stolen shares.
4. **Practical Deployment (Zero Expensive QKD Fiber Required):**
   Vaults physically swap **\$200 10TB sealed QRNG OTP drives** (~40 billion 256B votes) once every 5–10 years, then communicate over standard TCP/IP internet. Everyday users download denominated **\$10-capped tickets** into their **iPhone/Mac Secure Enclave** (max \$200/day), while high-value deeds use a **\$5 NFC hardware card** + **0ms instant atomic finality** (with opt-in 24h Time-Locks) + **5 Emergency Kill-Switch OTPs**.

---

## Full Transparency: What Is Real vs. What Is Simulated in v1

Because this repository is published as an **open research paper and reference simulation**, we explicitly distinguish real cryptographic code from prototype shortcuts:

| Component | Status in v1 | Production Requirement |
| :--- | :--- | :--- |
| **$\text{GF}(2^{127} - 1)$ Arithmetic, Wegman–Carter MAC, OTP-XOR** | **Real & exact** (`packages/core/src/crypto/`) | Ready as-is (compile to Rust/C for ~200ns HFT speeds). |
| **Shamir 3-of-5 Split, Lagrange Reconstruct, Proactive Refresh** | **Real & exact** (`packages/core/src/crypto/shamir.js`) | Replace single-process dealer with multi-server **IT-DKG** (BGW/Gennaro). |
| **Per-Node Independent OTP Pools & Single-Use Burn** | **Real & verified** (`packages/core/test/core.test.js`) | Persist burn indices to durable ACID storage on separate servers. |
| **Entropy Source (`crypto.randomBytes`)** | **Simulated** (OS CSPRNG stand-in) | Replace with off-the-shelf physical **QRNG chip** (e.g., photon beam splitter). |
| **5-Vault Cluster & 1,000-Node Global Map** | **Simulated** (single Node.js process, synchronous vote tally) | Deploy across physically separate servers/jurisdictions running asynchronous **Bracha/BGW IT-BFT**. |
| **Live 100-OTP Codebook in Browser UI** | **Educational Demo Only** (exposes raw hex so readers can inspect it) | Raw OTP bytes must **never** leave the Secure Enclave / NFC hardware element. |

---

## Open Research Questions & Contributions Welcome

We invite cryptographers, distributed-systems engineers, and security researchers to critique, fork, and improve this model—especially around:
* Multi-round asynchronous IT-DKG and proactive share refresh over real WAN latencies.
* Standardized NFC / Secure Element hardware protocols for denominated OTP spending caps and 200ms kill-switch revocation.
* Formal verification of open federated peering ceremonies (preventing Sybil vaults without centralized gatekeepers).

---

## Quick Start (Run the Simulation Locally)

```bash
git clone --recurse-submodules https://github.com/mcnutt1414/post-np-informatic-security.git
cd post-np-informatic-security

# Run all core protocol + detached agent unit tests (Node 20+, zero dependencies)
npm test

# Start the interactive 7-page web simulation on http://127.0.0.1:3456
npm start
```
