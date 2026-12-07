# Sovereign Deed — P=NP-Resistant Tokenized Property Rights & Security Agent

A first-principles, zero-dependency prototype exploring how **tokenized property rights, payments, and messaging** can remain mathematically secure even if computational cryptography (`RSA`, `ECDSA`, `Ed25519`, `SHA-256` PoW) collapses under quantum computing, AI cryptanalysis, or `P = NP`—while verifying **100x–500x faster (~200ns)** than elliptic-curve signatures.

## Architecture Highlights

1. **Per-Node Independent 100-OTP Pools (`src/crypto/otp.js`)**
   - Every user holds **5 mathematically independent 100-OTP pools** (one unique pool per custodian vault) modeled on QRNG physical entropy—so hacking 1 vault leaks **0 bits** of the other 4 vaults' keys.
   - Commands are **OTP-XOR encrypted** and authenticated with **Wegman–Carter Universal-Hash MACs** over $\text{GF}(2^{127} - 1)$ ($\sim 200\text{ns}$ verification, $2^{-127}$ online blind-guess bound) with strict single-use burn enforcement.

2. **5-Vault Federated Custodians & 1,000-Node Global Simulator (`src/network/custodians.js`, `src/network/globalSim.js`)**
   - 5 heterogeneous custodians (`Zurich`, `Tokyo`, `Toronto`, `Singapore`, `Virginia`) running 5 different OSes, holding **3-of-5 Shamir Secret Sharing** (`src/crypto/shamir.js`) with **Proactive Share Refresh** and **4-of-5 IT-BFT consensus**.
   - Vaults communicate over the normal internet using pre-shared **\$200 10TB sealed OTP drives** (~40B votes/drive, zero QKD fiber required).
   - Interactive **1,000-Node Global Decentralized Network** simulator across 6 continents & 5 OS families (667-of-1,000 IT-BFT quorum, 501-of-1,000 Shamir secrecy threshold).

3. **0ms Instant Atomic Finality & Immutable Property Ledger (`src/ledger/registry.js`)**
   - Transfers settle with **0ms instant atomic finality** by default (HFT-ready), with an **opt-in 24-hour Time-Lock** for family real estate.
   - Selling a property atomically **revokes the Seller's control**, **rotates fresh Shamir shares**, and **binds the deed exclusively to the Buyer's independent OTP pools**.

4. **Detached Optional Personal Security Agent ("Granny Guardian") (`src/agent/securityAgent.js`)**
   - **Detached out of the box** (`ZERO KEY CUSTODY`). Users can optionally connect it on `/agent` for plain-English monitoring, 24/7 surveillance, emergency time-lock freezes, and automated Proactive Share Refreshes.

## Quick Start

```bash
# Run all 6 cryptographic & protocol tests (zero dependencies, Node 20+)
npm test

# Start the interactive multi-page web app
npm start
# Open http://127.0.0.1:3456
```

## Pages Included
- `/` — **Home & Deeds** + **19-Slide Animated Keynote Walkthrough Popup**
- `/quantum-lab` — **50/50 Photon Splitter QRNG**, **Live 100-OTP Codebook Inspector**, and **Shamir Curve**
- `/custodians` — **5-Vault Sealed-OTP Mesh** & Live Attack Simulator (Replay, Spoof Node, Hack Vault)
- `/global-network` — **1,000-Node Global Map** (Continent Seizure, OS Zero-Day, Black Swan)
- `/ledger` — **Immutable Property Audit Ledger** with expandable IT-BFT proofs
- `/agent` — **Detached Zero-Custody Granny Guardian Watchtower**
- `/brief` — **Cryptographer Brief** (Solana/Ed25519 vs. 200ns Wegman–Carter, iPhone Secure Enclave, roadmap)
