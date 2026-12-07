# Post-NP Informatic Security (`post-np-informatic-security`)

An umbrella repository composing **3 modular repositories** for **Post-NP Informatic Security**—a first-principles framework for securing tokenized property rights, payments, and messaging using Information-Theoretic Cryptography (even if `P = NP` or quantum/AI collapses asymmetric public-key math).

## Constituent Repositories

| Submodule Path | Standalone GitHub Repo | Responsibility |
| :--- | :--- | :--- |
| `packages/core` | [mcnutt1414/post-np-core](https://github.com/mcnutt1414/post-np-core) | Core protocol, whitepaper ([PROPOSAL.md](https://github.com/mcnutt1414/post-np-core/blob/main/PROPOSAL.md)), per-node QRNG OTPs, ~200ns Wegman–Carter MACs, Shamir 3-of-5 + Proactive Refresh, IT-BFT custodians, and 1,000-node global simulator. |
| `packages/agent` | [mcnutt1414/post-np-agent](https://github.com/mcnutt1414/post-np-agent) | Optional, detached **zero-custody** Personal Security Agent ("Granny Guardian") watchtower sidecar—never holds OTP keys. |
| `packages/demo` | [mcnutt1414/post-np-demo](https://github.com/mcnutt1414/post-np-demo) | Interactive 7-page web app, Live 100-OTP Codebook, 1,000-node global attack map, and 19-slide minimalist Keynote walkthrough. |

## Quick Start

```bash
git clone --recurse-submodules https://github.com/mcnutt1414/post-np-informatic-security.git
cd post-np-informatic-security

# Run core protocol + detached agent test suites (zero external dependencies)
npm test

# Start the live multi-page web app on http://127.0.0.1:3456
npm start
```
