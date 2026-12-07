# Sovereign Deed — Composed Umbrella Repository (`security-agent`)

This umbrella repository composes the **3 independent Sovereign Deed repositories** via Git submodules so each architectural boundary lives in its own standalone repo while running together out of the box.

## Constituent Repositories

| Submodule Path | Standalone GitHub Repo | Responsibility |
| :--- | :--- | :--- |
| `packages/core` | [mcnutt1414/sovereign-deed-core](https://github.com/mcnutt1414/sovereign-deed-core) | Core `P = NP`-resistant protocol, mathematical proposal (`PROPOSAL.md`), per-node QRNG OTPs, ~200ns Wegman–Carter MACs, Shamir 3-of-5 + Proactive Refresh, IT-BFT custodians, and 1,000-node global simulator. |
| `packages/agent` | [mcnutt1414/sovereign-deed-agent](https://github.com/mcnutt1414/sovereign-deed-agent) | Optional, detached **zero-custody** Personal Security Agent ("Granny Guardian") watchtower sidecar—never holds OTP keys. |
| `packages/demo` | [mcnutt1414/sovereign-deed-demo](https://github.com/mcnutt1414/sovereign-deed-demo) | Interactive 7-page web app, Live 100-OTP Codebook, 1,000-node global attack map, and 19-slide minimalist Keynote walkthrough. |

## Quick Start (Composed System)

```bash
git clone --recurse-submodules https://github.com/mcnutt1414/security-agent.git
cd security-agent

# Run core protocol + detached agent test suites (zero external dependencies)
npm test

# Start the live multi-page web app on http://127.0.0.1:3456
npm start
```
