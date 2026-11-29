# Submission sheet: Build Before Q-Day

Copy-ready values for the project form at https://build.qorechain.io. Rules last read on
29 November 2026; the organisers say they may change. **Deadline: 2 December 2026, 23:59 UTC.**
There is no submit button: the project becomes read-only at the deadline.

## Form fields

| Field | Value |
|---|---|
| Name | Forrel |
| Category | Quantum Pass |
| Description | A post-quantum release and firmware signing log. Maintainers sign each release's SHA3-256 hash with ML-DSA-87; the registry on QoreChain accepts it only if `pqcVerify` does. Anyone can drop in a file and see whether it is genuine or revoked, with no wallet. |
| Repository | https://github.com/Dominion116/forrel (public, MIT) |
| Cover image | [`featured-image.png`](./featured-image.png) (1920 × 1080) |
| Video | *add your link* (3 minutes or less, showing the project working) |
| Testnet address | `qor1uamlus9thq83fhk7el7d8kxyqclhvcrnwp5s8v` ([its transactions](https://explore.qore.network/address/qor1uamlus9thq83fhk7el7d8kxyqclhvcrnwp5s8v), Testnet) (also add any other address linked from QoreX that sent transactions) |
| Contract | `0xd438B0A22F2404C8f10c1dbBBA6cA56B391E997d` |
| Kits and features | Select only what is in the code: QoreChain SDK, create-qorechain-dapp, QoreSign, QoreX integration, and the Solidity PQC verify and key status features |
| AI-native option | Tick it to enter Best AI-Native Build ([`AI_USAGE.md`](../AI_USAGE.md)) |
| Country | *your choice, for the Regional Award* |

## How it's made

> Forrel is a Next.js app, a TypeScript core shared with a CLI, and a Solidity registry on Diana.
> It started from `create-qorechain-dapp` 0.14.0: the `foundry` template lives in `contracts/`
> and the `viem-wagmi` template's QoreX wiring was moved into `apps/web`. ML-DSA-87 signatures
> (via `@noble/post-quantum`, byte-identical to `@qorechain/qoresign`) cover domain-separated
> messages that the contract rebuilds and checks with `pqcVerify`. Registering requires a proven
> key via `pqcKeyStatus`. Keys and signatures are stored with SSTORE2 so verification doesn't
> depend on old logs. Transactions go through QoreX under an EVM authorisation window.

## Quantum Pass requirements

| Requirement | Evidence |
|---|---|
| Small original app | This repository, first commit 27 November 2026 |
| Uses `create-qorechain-dapp` (checked by hand) | README "Starter kit", [`scaffold-notes.md`](./scaffold-notes.md), `contracts/` |
| Connects QoreX | `apps/web/lib/wallet/` |
| Deployed on testnet | README "Proof on-chain" |
| One hybrid-signed transaction through QoreX | Five `MsgOpenEVMWindow` transactions opened in QoreX, each with a `PQCHybridSignature` (README "Hybrid-signed transactions") |
| Team of 1 to 2 | Confirm on the form |

## Your checklist before the deadline

- [ ] Registration is complete: GitHub, X and a QoreX testnet address all connected; 18 or older.
- [ ] Every team member is registered individually (one account each).
- [ ] This repository is not used by any other submitted project.
- [ ] The video is 3 minutes or less and its link opens in a private window.
- [ ] Add a hybrid-signed QoreX window to "How it's made", for example `D80E7281711B9E9D992735CB95767C8EC623A65E59AB3657B1228759C5511191` (opened in QoreX before registering `forrel-demo`). Five QoreX windows are listed in the README.
- [ ] The kits show as **Verified** where possible (**Check again** in My space).
- [x] Publish v1.0.1 (done: tx `0x08f197c1…15f966`).
- [ ] No keyfile, seed phrase or `.env` file is committed.
