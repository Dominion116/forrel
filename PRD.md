# Forrel: Product Requirements Document

**Product:** Forrel, a post-quantum release and firmware signing log on QoreChain
**Hackathon:** Build Before Q-Day by QoreChain
**Category:** Quantum Pass
**Submission deadline:** 2 December 2026, 23:59 UTC (target: submit by 12:00 UTC)
**Status:** Draft v1, 27 November 2026
**Surfaces:**
- Landing page (`/`)
- Web app (`/app/*`)
- Command-line tool (`forrel`)

---

## 1. Summary

Forrel lets software and firmware maintainers publish a record of each release: the file's hash, signed with an ML-DSA-87 key. Every record is checked by QoreChain's `pqcVerify` precompile before it is accepted, so the log can only ever hold valid post-quantum signatures. Anyone can drop a file into the web app and see within seconds whether it is a genuine, unrevoked release. No wallet is needed to verify.

**One-liner:** *Releases that still verify after Q-Day.*

## 2. Problem

- **Long-lived trust.** Devices shipped today check update signatures for 10 years or more. A router, medical pump or car module sold in 2026 will still be accepting "signed" updates in 2036.
- **The algorithms break.** Release and firmware signatures today are mostly ECDSA, RSA or Ed25519. A quantum-capable attacker can forge them and push malicious updates that devices and users accept as genuine.
- **The deadline is soon.** The NSA's CNSA 2.0 timetable puts software and firmware signing first in line: prefer quantum-resistant signatures from 2025 and use them exclusively by 2030. ML-DSA-87 is among the approved algorithms.
- **Gaps in today's tools:**
  - Release logs rely on classical keys.
  - Checksum files on download pages can be swapped by whoever controls the page.
  - Users have no simple way to check a file they already downloaded.

## 3. Solution

1. **A public, append-only registry contract on QoreChain's Diana testnet.** A record is accepted only when its ML-DSA-87 signature passes `pqcVerify` (`0x…0a01`) on-chain.
2. **A wallet-free verifier.** You drop a file in, it is hashed locally with SHA3-256, the registry is queried with a read-only `eth_call`, and the result is shown with a link to the on-chain record.
3. **Publishing from the browser or from CI.** Maintainers can publish from the web app or from a CLI that fits release pipelines. Signing can happen offline, with submission done separately.
4. **Key safety built in.** A release signing key can be rotated (signed by the old key), recovered with an offline recovery key, and used to revoke ("yank") bad releases. Every one of these actions is itself ML-DSA-87 signed and checked on-chain.

## 4. Goals and Non-Goals

### Goals
- **G1.** A judge can verify a real release on Diana in under 3 minutes from the README, without installing anything.
- **G2.** Every state-changing action that matters (publish, rotate, revoke) is authorized by an ML-DSA-87 signature verified on-chain by `pqcVerify`.
- **G3.** Publish works both from the browser and from the CLI, and both produce the same signed message format.
- **G4.** Verification keeps working even if old event logs are pruned. Everything verification needs is stored in contract state.
- **G5.** Meet every Quantum Pass requirement:
  - scaffolded with `create-qorechain-dapp`
  - QoreX connected
  - deployed on Diana
  - at least one hybrid-signed transaction

### Non-Goals (for the hackathon build)
- Device-side (embedded) verification firmware. We explain how a device would use the log, but don't build it.
- Mainnet deployment. `pqcVerify` is testnet-only today.
- Hosting the artifacts themselves. Forrel stores hashes, not files.
- A backend, database or indexer. Everything reads straight from the chain.
- Support for wallets other than QoreX.

## 5. Users

| Persona | Need | Primary surface |
|---|---|---|
| **Maintainer**: an open-source or firmware maintainer | Publish signed releases with little friction; rotate keys safely | `/app` publish flow, CLI |
| **Release engineer**: owns CI pipelines | Sign in CI, submit automatically, keep the signing key off the build server | CLI (`sign` offline, then `publish`) |
| **Downloader**: an end user, IT admin or security auditor | "Is this file genuine?" with no account and no wallet | `/` verify widget, `/app/verify` |
| **Judge**: hackathon jury | See it working, see on-chain proof, understand the post-quantum guarantees quickly | Landing page, README, `/app` |

## 6. User Stories

**Maintainer**
- US-1: I can register a project with a unique slug and get a release signing key and a recovery key, without the keys ever leaving my machine unencrypted.
- US-2: I can drop an artifact into the browser, enter a version, review exactly what will be signed, sign it locally and publish it through QoreX.
- US-3: I can rotate my signing key. The new key is authorized by the old key, or by the recovery key if the old one is lost.
- US-4: I can revoke a bad release and give a reason. Verifiers then see it as revoked.

**Release engineer**
- US-5: I can run `forrel sign` on an offline machine to produce a bundle file, then run `forrel publish bundle.json` from CI with only a funded submitter key.
- US-6: I can run `forrel verify <file>` in CI as a gate, and it exits non-zero on mismatch.

**Downloader**
- US-7: I can drop a file onto the landing page and get one of four answers: Verified, Revoked, Unknown, or Error with a reason.
- US-8: I can open a permalink (`/app/r/<hash>`) that someone sent me and see the verdict for that hash.
- US-9: I can press "Re-check signature" to re-run `pqcVerify` live through a free `eth_call`, so I don't have to trust the UI.

**Judge**
- US-10: The landing page shows live data from the chain (the latest releases and a registry counter), not mock data.
- US-11: The README links every claim to a testnet transaction.

## 7. Tech Stack

| Layer | Choice | Notes |
|---|---|---|
| Scaffold | `create-qorechain-dapp` 0.14.0 | Required by Quantum Pass. Keep its QoreX/SDK wiring. If its template is not Next.js, move the generated wallet and SDK code into the Next.js app and say so in the README. |
| Frontend | Next.js (App Router), TypeScript, React | `/` landing and `/app/*` as real routes |
| Styling | Tailwind CSS and shadcn/ui | Design tokens come from the UI samples provided (see §13) |
| Chain reads | viem | Public client on `https://evm-testnet.qore.host` (chain ID 9800). `eth_call` only for verification. |
| Wallet | QoreX via `@qorechain/sdk` 0.14.0 and the scaffold's wallet adapter | QoreX only |
| Post-quantum signing | `@qorechain/qoresign` 0.2.0 (primary); `@noble/post-quantum` `ml_dsa87` (fallback) | Whichever library's signatures pass `pqcVerify` in the Phase 4 gate wins |
| Hashing | `@noble/hashes` (`sha3_256`, streaming) | Hashes files in the browser incrementally, in a Web Worker |
| Contracts | Solidity ^0.8.24 and Foundry | `forge test`, `forge script` deploy to Diana |
| Large on-chain blobs | SSTORE2 pattern (data stored as contract bytecode) | Holds public keys and signatures in state so they survive log pruning |
| CLI | Node 20+, TypeScript, `commander`, `viem` | Shares the `@forrel/core` package with the web app |
| Monorepo | npm workspaces | `apps/web`, `packages/core`, `packages/cli`, `contracts` |
| Hosting | Vercel | Static and serverless; no database |
| Backend | None | Everything is read from the chain |

### Repository layout
```
forrel/
├─ apps/web/                 # Next.js (landing + /app)
│  ├─ app/(marketing)/page.tsx
│  ├─ app/app/...            # /app routes
│  ├─ components/
│  ├─ lib/chain/             # ChainClient interface + mock + live adapters
│  └─ workers/hash.worker.ts
├─ packages/core/            # message encoding, hashing, keyfile, signing, ABI
├─ packages/cli/             # `forrel` CLI
├─ contracts/                # Foundry project
│  ├─ src/ForrelRegistry.sol
│  ├─ src/lib/SSTORE2.sol
│  ├─ src/lib/PQC.sol        # pqcVerify / pqcKeyStatus wrappers
│  ├─ test/
│  └─ script/Deploy.s.sol
├─ docs/                     # threat model, message spec, demo script
├─ README.md
└─ LICENSE                   # MIT or Apache-2.0
```

## 8. Architecture

```
          ┌──────────────────────── Browser ────────────────────────┐
          │  Landing (/)          /app (verify, projects, publish)  │
          │      │                         │                        │
          │  hash.worker (SHA3-256)   @forrel/core (encode, sign)   │
          │      │                         │                        │
          │  viem public client ──── eth_call ────┐   QoreX (tx) ───┼──┐
          └────────────────────────────────────────┼─────────────────┘  │
                                                   ▼                    ▼
                                   ┌──────── QoreChain Diana (EVM, 9800) ─────────┐
                                   │  ForrelRegistry                              │
                                   │   ├─ pqcVerify     0x…0a01  (ML-DSA-87)       │
                                   │   ├─ pqcKeyStatus  0x…0a02  (owner check)     │
                                   │   └─ SSTORE2 blobs (pubkeys, signatures)     │
                                   └──────────────────────────────────────────────┘
                                                   ▲
          CI / offline machine:  forrel sign  →  bundle.json  →  forrel publish
```

**Key principle:** `@forrel/core` is the single source of truth for the message encoding. The web app, the CLI and the Foundry tests all use the same test vectors.

**Mock-first data layer:** the UI talks only to a `ChainClient` interface:
```ts
interface ChainClient {
  getStats(): Promise<RegistryStats>;
  listProjects(page: Page): Promise<ProjectSummary[]>;
  getProject(slug: string): Promise<Project | null>;
  listReleases(projectId: Hex, page: Page): Promise<Release[]>;
  findByArtifact(hash: Hex): Promise<Release[]>;
  recheckSignature(releaseId: bigint): Promise<boolean>;   // live pqcVerify eth_call
  getWindowStatus(addr: Hex): Promise<EvmWindowStatus>;
  // writes (live adapter uses QoreX)
  registerProject(input: RegisterInput): Promise<TxResult>;
  publish(bundle: SignedBundle): Promise<TxResult>;
  rotateKey(input: RotateInput): Promise<TxResult>;
  revoke(input: RevokeInput): Promise<TxResult>;
}
```
`MockChainClient` (deterministic fixtures) powers Phases 1 and 2. `LiveChainClient` replaces it in Phase 5 through a single environment flag, `NEXT_PUBLIC_CHAIN_MODE=mock|live`.

## 9. Information Architecture

| Route | Purpose | Wallet needed |
|---|---|---|
| `/` | Landing page with an inline verify widget | No |
| `/app` | Home: large verify drop zone, recent releases, registry stats | No |
| `/app/verify` | Full-page verifier (drop a file or paste a hash) | No |
| `/app/r/[hash]` | Permalink verdict for an artifact hash | No |
| `/app/projects` | Browse and search projects | No |
| `/app/projects/[slug]` | Project page: keys, release timeline, badge snippet | No |
| `/app/projects/[slug]/releases/[version]` | Release detail and live re-check | No |
| `/app/new` | Register a project (key generation wizard) | Yes |
| `/app/projects/[slug]/publish` | Publish a release | Yes (QoreX submits) |
| `/app/projects/[slug]/keys` | Rotate the key or revoke a release | Yes |
| `/app/how-it-works` | Technical explainer: message format, trust model | No |

Global app shell:
- Top bar: logo, Verify, Projects, New project, network badge ("Diana testnet"), QoreX connect button.
- Footer: registry address, links to the explorer, GitHub and docs.

## 10. Landing Page (`/`)

The landing page must load fast, read clearly to a non-expert, and show live chain data. Sections in order:

1. **Hero**
   - Headline (draft): "Releases that still verify after Q-Day."
   - Sub: "Forrel records every release's fingerprint with a post-quantum signature, checked on-chain. Drop any file to see if it's genuine."
   - Primary CTA: **Verify a file** (scrolls to the widget). Secondary: **Publish your releases** (`/app/new`).
   - A live strip: "N releases · M projects · last published X min ago", read from the chain.
2. **Inline verify widget**: the same component as `/app/verify`, in compact form. Four outcomes (see §11.2).
3. **The problem**: three short cards.
   - "Devices trust updates for a decade"
   - "Today's release signatures fall to quantum computers"
   - "Checksum pages can be swapped"
   - A footnote cites the CNSA 2.0 timeline.
4. **How it works**: three steps with small diagrams.
   1. **Fingerprint.** SHA3-256 of the exact bytes.
   2. **Sign.** ML-DSA-87, offline if you like.
   3. **Checked on-chain.** `pqcVerify` accepts or rejects. Nothing unsigned gets in.
5. **Live proof**: the latest 5 releases from the registry (project, version, short hash, time, a "View on explorer" link), and a "Re-check signature" button on one of them.
6. **For your pipeline**: a CLI snippet with a copy button:
   ```
   npx forrel sign ./dist/app.bin --project acme-router --version 2.4.1
   npx forrel publish ./app.bin.forrel.json
   npx forrel verify ./app.bin
   ```
7. **What's post-quantum, and what isn't**: an honest table.
   - ML-DSA-87 release signatures: PQ ✓
   - SHA3-256 fingerprints: PQ-safe ✓
   - Your QoreChain account: hybrid ML-DSA-87 + classical ✓
   - The EVM transport signature: classical, but it can't forge a release because the contract checks the ML-DSA signature
   - Testnet only: `pqcVerify` isn't on mainnet yet
8. **FAQ** (5–6 items):
   - Do I need a wallet to verify? (No.)
   - Where are files stored? (Nowhere; only hashes.)
   - What if I lose my key? (Recovery key.)
   - What if a release is bad? (Revoke.)
   - Why QoreChain? (Native PQ signature verification on-chain.)
   - Is this production-ready? (No; testnet.)
9. **Footer**:
   - Registry address with a copy button and an explorer link.
   - GitHub, Docs (`/app/how-it-works`), "Built for Build Before Q-Day".
   - License.

**Landing acceptance criteria**
- Largest Contentful Paint under 2.5 s on a mid-range phone over 4G. Live data loads after the static hero renders.
- The verify widget works with no wallet installed.
- Works at 360 px width with no horizontal scroll.
- Light and dark modes follow the provided UI samples.

## 11. App Screens (`/app`)

Each screen must ship all of its states: **empty, loading, success, error**, and where relevant **disconnected wallet** and **wrong network**.

### 11.1 `/app` Home
- Large drop zone ("Drop a file to verify, or paste a SHA3-256 hash").
- Registry stats: projects, releases, revocations, latest block read.
- A "Recent releases" table (paginated, read from storage views).
- A CTA card: "Publish your own releases" → `/app/new`.

### 11.2 `/app/verify` and the verify widget
**Input options**
- A file, dropped or picked. It is hashed in a Web Worker with streaming SHA3-256. Show a progress bar for files over 20 MB.
- A pasted hash: 64 hex characters, with or without `0x`.

**Result states**
| State | Trigger | UI |
|---|---|---|
| **Verified** | At least one matching release; latest match not revoked | Green card: project, version, published time, key epoch, tx link, "Re-check signature" button, permalink copy |
| **Revoked** | The match is revoked | Red/amber card: revocation reason, revoked time, and a link to a newer version if one exists |
| **Multiple matches** | The same hash was published under several projects or versions | A list of matches, each with its own status |
| **Unknown** | No record | Neutral card: "This exact file has never been published to Forrel." Show the computed hash and how to compare it with the vendor. |
| **Error** | RPC failure, or a malformed hash | Error message with a retry button; the computed hash stays visible |

- Always show the computed hash, with a copy button.
- **Re-check signature** reads the stored public key and signature (from SSTORE2) and calls `pqcVerify` through `eth_call`. It shows "Signature valid ✓ (checked live at block N)".

### 11.3 `/app/r/[hash]`
A server-rendered permalink that shows the same result card for the hash. Includes Open Graph meta so links preview nicely.

### 11.4 `/app/projects`
- A searchable list: slug, owner (short address), number of releases, latest version, key epoch.
- Search matches slugs client-side over the paginated list.

### 11.5 `/app/projects/[slug]`
- **Header:** slug, owner, created at.
- **Keys panel:**
  - Current signing key: epoch, a short fingerprint (the first 8 bytes of SHA3-256 of the public key, shown as hex), and the full key on expand.
  - Recovery key fingerprint.
  - Rotation history.
- **Release timeline:** version, hash, time, and status (active or revoked).
- **"Badge" snippet:** a Markdown link to the project page. A dynamic SVG badge is a stretch goal.
- **Owner actions** (visible only to the connected owner): Publish, Keys.

### 11.6 `/app/projects/[slug]/releases/[version]`
- Every field of the release.
- The exact signed message, decoded field by field, plus its raw hex.
- The public key and signature (collapsible, with byte counts: 2,592 / 4,627).
- A Re-check button.
- Explorer links for the publish transaction and, if revoked, the revoke transaction.

### 11.7 `/app/new`: register a project (wizard)
1. **Connect QoreX.** Check:
   - the network is Diana (9800);
   - `pqcKeyStatus(owner)` shows the key is registered and `possessionProven`;
   - an EVM window is open and lists the registry in `allowed_targets`.
   Each failed check shows a fix-it panel with exact instructions, for example the `qorechaind tx pqc open-evm-window …` command.
2. **Choose a slug** (`^[a-z0-9-]{3,40}$`). Availability is checked live.
3. **Generate keys** in the browser: the signing key and the recovery key (ML-DSA-87, from 32-byte random seeds).
4. **Protect the keys**:
   - Set a passphrase (with a strength meter).
   - Download `slug.signing.forrel-key.json` and `slug.recovery.forrel-key.json`.
   - Tick a checkbox: "I stored the recovery key offline".
5. **Review and submit.** Show what will go on-chain (public keys only), the estimated gas, and the window headroom. Submit through QoreX.
6. **Success.** Project link, transaction link, "Publish your first release" CTA.

### 11.8 `/app/projects/[slug]/publish`
1. **Load the signing keyfile and passphrase.** It is decrypted in memory only. Show the key fingerprint and require that it matches the on-chain current key; on mismatch, block and explain.
2. **Drop the artifact.** Hash it with a progress bar.
3. **Version and optional notes.** The version must be unique for the project (checked live). Notes are hashed into `metaHash`; the text is kept in the bundle, not stored on-chain.
4. **Review the signed message.** A field-by-field table:
   - domain
   - chainId
   - registry
   - projectId
   - seq
   - versionHash
   - artifactHash
   - metaHash
5. **Sign locally.** The keyfile never leaves the browser. Offer "Download bundle" for offline or CI submission.
6. **Submit through QoreX.** Then show pending, confirmed (tx link) or failed (decoded revert reason).
7. **Success** card with a permalink and a "Verify a file" CTA.

### 11.9 `/app/projects/[slug]/keys`
- **Rotate:** choose an authority (current key or recovery key), load that keyfile, generate a new signing key, download the new keyfile, sign the rotation message, submit.
- **Revoke:** pick a release and a reason (`0 = unspecified, 1 = compromised, 2 = critical bug, 3 = superseded`), sign with the current key, submit.

### 11.10 `/app/how-it-works`
- The message format spec (§12.2), the trust model, the threat model summary and the contract address.
- Links to the source and the test vectors.

## 12. Smart Contract Specification

### 12.1 `ForrelRegistry.sol`

```solidity
struct Project {
    address owner;
    address signingKeyPtr;    // SSTORE2 pointer to 2,592-byte ML-DSA-87 pubkey
    address recoveryKeyPtr;   // SSTORE2 pointer
    uint32  keyEpoch;         // increments on rotation
    uint64  nextSeq;          // next release sequence number
    uint64  createdAt;
    string  slug;
}

struct Release {
    bytes32 projectId;
    uint64  seq;
    uint32  keyEpoch;
    uint64  publishedAt;
    bytes32 versionHash;
    bytes32 artifactHash;     // SHA3-256 (FIPS 202) of the artifact
    bytes32 metaHash;
    address signaturePtr;     // SSTORE2 pointer to 4,627-byte signature
    address signingKeyPtr;    // key used (pointer snapshot)
    bool    revoked;
    uint8   revokeReason;
    string  version;
}
```

**State**
- `mapping(bytes32 => Project) projects`, where `projectId = keccak256(bytes(slug))`
- `Release[] releases`
- `mapping(bytes32 => mapping(bytes32 => uint256)) releaseIdPlusOne`, keyed by projectId then versionHash
- `mapping(bytes32 => uint256[]) releasesByArtifact`
- `mapping(bytes32 => uint256[]) releasesByProject`
- `bytes32[] projectIds` (for pagination)

**Functions**
| Function | Auth | Checks |
|---|---|---|
| `registerProject(string slug, bytes signingPubkey, bytes recoveryPubkey)` | Any caller whose `pqcKeyStatus(msg.sender)` is registered and possession-proven | The slug is valid and unused; both keys are exactly 2,592 bytes; the two keys differ |
| `publish(bytes32 projectId, string version, bytes32 artifactHash, bytes32 metaHash, bytes signature)` | **Anyone** (relayer-friendly); authority comes from the signature | Project exists; version unused; signature is 4,627 bytes; `pqcVerify(currentKey, sig, PUBLISH_MSG)` returns true |
| `rotateKey(bytes32 projectId, bytes newPubkey, bool viaRecovery, bytes signature)` | Anyone; authority comes from the signature | `pqcVerify(viaRecovery ? recoveryKey : currentKey, sig, ROTATE_MSG)`; the new key differs from the current and recovery keys |
| `revoke(uint256 releaseId, uint8 reason, bytes signature)` | Anyone; authority comes from the signature | Not already revoked; `pqcVerify(currentKey, sig, REVOKE_MSG)` |
| `transferOwnership(bytes32 projectId, address newOwner)` | `owner` | Metadata ownership only; grants no signing authority |

**Views (all paginated):**
- `getProject(projectId)`, `getProjectBySlug(slug)`
- `getRelease(id)`, `getSignature(id)`, `getPubkey(ptr)`
- `releasesOfArtifact(hash, offset, limit)`, `releasesOfProject(projectId, offset, limit)`
- `listProjects(offset, limit)`, `stats()`

**Events:**
- `ProjectRegistered(projectId, slug, owner)`
- `ReleasePublished(releaseId, projectId, seq, version, artifactHash)`
- `KeyRotated(projectId, newEpoch, viaRecovery)`
- `ReleaseRevoked(releaseId, reason)`

The UI uses events only for "live" updates. It **never** depends on old logs, because testnet history is pruned.

**Custom errors:**
- `InvalidSlug`, `SlugTaken`, `BadKeyLength`, `BadSigLength`, `UnknownProject`
- `VersionExists`, `SignatureInvalid`, `PrecompileUnavailable`, `AlreadyRevoked`, `NotOwner`, `OwnerNotPQRegistered`

### 12.2 Signed message formats (domain-separated, `abi.encodePacked`)

```
PUBLISH_MSG = "FORREL/v1/PUBLISH" ‖ uint256 chainId ‖ address registry ‖ bytes32 projectId
              ‖ uint64 seq ‖ bytes32 keccak256(version) ‖ bytes32 artifactHash ‖ bytes32 metaHash

ROTATE_MSG  = "FORREL/v1/ROTATE"  ‖ uint256 chainId ‖ address registry ‖ bytes32 projectId
              ‖ uint32 keyEpoch ‖ bytes32 keccak256(newPubkey) ‖ bool viaRecovery

REVOKE_MSG  = "FORREL/v1/REVOKE"  ‖ uint256 chainId ‖ address registry ‖ bytes32 projectId
              ‖ uint256 releaseId ‖ uint8 reason
```
- `seq` and `keyEpoch` stop replays. `chainId` and `registry` stop cross-deployment replays.
- `packages/core` exports `encodePublishMsg()` and its siblings, plus **test vectors** in `packages/core/vectors/*.json`. Foundry tests and CLI tests both consume them.
- **Which bytes are signed:** the ML-DSA-87 signature covers the raw message bytes, using the FIPS 204 "pure" variant with an empty context, unless Phase 4 shows the precompile expects otherwise. Record the finding in `docs/message-spec.md`.

### 12.3 Precompile usage (`PQC.sol`)
```solidity
address constant PQC_VERIFY     = address(uint160(0x0a01)); // avoids checksum-literal issues
address constant PQC_KEY_STATUS = address(uint160(0x0a02));

function verify(bytes memory pk, bytes memory sig, bytes memory msg_) internal view returns (bool) {
    (bool ok, bytes memory ret) = PQC_VERIFY.staticcall(
        abi.encodeWithSignature("pqcVerify(bytes,bytes,bytes)", pk, sig, msg_));
    if (!ok || ret.length != 32) revert PrecompileUnavailable(); // inactive precompiles return 0x
    return abi.decode(ret, (bool));
}
```
- `pqcKeyStatus(address)` returns `(bool registered, uint8 algorithmId, bytes pubkey, bool possessionProven)`. Check the return length, `algorithmId == 1` and `possessionProven`.

### 12.4 Gas budget (rough, testnet)
| Action | Estimate |
|---|---|
| `registerProject` (2 × SSTORE2 of 2.6 KB) | ~1.4M |
| `publish` (pqcVerify ≈ 85k, calldata ≈ 120k, SSTORE2 sig ≈ 0.95M, storage ≈ 150k) | ~1.3M |
| `rotateKey` | ~0.8M |
| `revoke` | ~0.15M |

The EVM window's `max-value` must cover the fees of every admitted transaction. The UI shows the remaining headroom.

### 12.5 Foundry tests
- **Unit tests** use `vm.etch` to put a mock verifier at `0x0a01`, plus a mock key-status contract at `0x0a02`. Forked execution cannot run QoreChain's custom precompiles, so real verification is covered by the live script in Phase 4.
- **Required cases:**
  - Happy paths: register, publish, rotate (both paths), revoke.
  - Replays: a publish with an old `seq`, a rotation with an old epoch.
  - Wrong-key and tampered-field signatures (each field flipped).
  - Bad lengths.
  - Inactive precompile (empty return) → `PrecompileUnavailable`.
  - Duplicate version.
  - Revoking twice.
  - A non-owner calling `transferOwnership`.
  - Fuzz the slug validator and the field tampering.
- **Coverage target:** over 90% of lines in `ForrelRegistry`.

## 13. Design System and UI

- **Visual direction:** taken from the UI samples you provide for Forrel. Phase 0 turns them into tokens:
  - colors, with light and dark modes
  - type scale, spacing, radii, shadows, motion
  - as Tailwind theme values and CSS variables
- **Component inventory** (build in Phase 2, map onto the samples):
  - AppShell, TopBar, NetworkBadge, ConnectButton, Footer
  - DropZone (with hash progress), HashDisplay (truncate, copy, full on hover)
  - VerdictCard (Verified, Revoked, Unknown, Multiple, Error)
  - ReleaseTable, ReleaseTimeline, KeyFingerprint, KeyPanel
  - Wizard/Stepper, KeyfileDownloader, PassphraseField (strength meter)
  - MessageFieldTable (signed-message review), TxStatus (pending, confirmed, failed with decoded error)
  - WindowStatusPanel (EVM window checks and fix-its), StatsStrip
  - CodeSnippet (copy button), FAQ accordion, Toasts, Skeletons, EmptyState
- **Accessibility:**
  - WCAG 2.1 AA contrast, keyboard operable, visible focus, `aria-live` for verdict changes.
  - The verdict never relies on color alone; every verdict has an icon and text.
- **Copy rules:** plain language first, technical detail on expand. Never claim "quantum-proof"; say "post-quantum signatures (ML-DSA-87)".

## 14. CLI Specification (`forrel`)

| Command | What it does | Network |
|---|---|---|
| `forrel keygen --out <file>` | Generate an ML-DSA-87 key, saved as an encrypted keyfile | Offline |
| `forrel hash <file>` | Print the SHA3-256 | Offline |
| `forrel sign <file> --project <slug> --version <v> [--notes <file>] --key <keyfile> [--seq <n>]` | Produce `<file>.forrel.json` (fetches `seq` online unless `--seq` is given) | Offline-capable |
| `forrel publish <bundle.json>` | Submit the bundle with the submitter key | Online |
| `forrel verify <file> [--project <slug>] [--json]` | Print the verdict. Exit codes: 0 verified, 1 unknown, 2 revoked, 3 error | Read-only |
| `forrel rotate --project <slug> --key <authority-keyfile> [--recovery] --out <newkey>` | Rotate the signing key | Online |
| `forrel revoke --project <slug> --version <v> --reason <code> --key <keyfile>` | Revoke a release | Online |

**Environment variables:**
- `FORREL_RPC` (default `https://evm-testnet.qore.host`)
- `FORREL_REGISTRY`
- `FORREL_SUBMITTER_KEY` (an `eth_secp256k1` key whose account has an open EVM window)
- `FORREL_PASSPHRASE` (or an interactive prompt)

**Bundle format:**
```json
{ "v": 1, "chainId": 9800, "registry": "0x…", "projectId": "0x…", "slug": "acme-router",
  "seq": 7, "version": "2.4.1", "artifactHash": "0x…", "metaHash": "0x…",
  "notes": "optional text", "keyFingerprint": "0x…", "signature": "base64…" }
```

**Keyfile format:** the seed is encrypted, never the expanded 4,896-byte secret key.
```json
{ "v": 1, "alg": "ML-DSA-87", "publicKey": "base64…",
  "crypto": { "kdf": "scrypt", "N": 131072, "r": 8, "p": 1, "salt": "…",
              "cipher": "aes-256-gcm", "iv": "…", "ct": "…" } }
```

**Stretch:** a GitHub Action example, `.github/workflows/forrel.yml`, that signs on an air-gapped runner and publishes on tag.

## 15. Non-Functional Requirements

- **Security:**
  - Keys are decrypted in memory only, and buffers are cleared after use.
  - No analytics, no third-party scripts in `/app`, and a strict Content Security Policy.
  - Nothing is ever uploaded: files are hashed locally.
- **Performance:**
  - Hash 100 MB in under 4 s on a modern laptop (Web Worker, streaming).
  - A verdict in under 1.5 s after hashing.
- **Reliability:**
  - The UI uses storage views only, never old logs.
  - RPC calls retry with backoff.
  - A clear error message when the precompile is unavailable.
- **Compatibility:** latest Chrome, Firefox, Safari and Edge; mobile verify works (file picker).
- **Licensing:** MIT or Apache-2.0. Credit `create-qorechain-dapp`, `@qorechain/*`, `@noble/*` and shadcn/ui in the README.

## 16. Threat Model (summary; full version in `docs/THREAT_MODEL.md`)

| Threat | Mitigation |
|---|---|
| A quantum attacker forges a release signature | ML-DSA-87 signatures, verified on-chain; classical signatures are never trusted for release authority |
| A stolen or leaked classical EVM key | The submitter key only pays gas. It cannot publish, rotate or revoke without a valid ML-DSA-87 signature. |
| Signing key compromised | Revoke the affected releases, then rotate via the recovery key |
| A replayed signature (same or another deployment) | `seq`, `keyEpoch`, `chainId` and `registry` are bound into every message |
| A malicious download page shows the wrong hash | Users hash the file locally; the verdict comes from the chain |
| UI tampering (Forrel's site is compromised) | The CLI verifies independently; "Re-check signature" uses a raw `eth_call`; the contract is open source |
| Precompile inactive or returning empty | `PrecompileUnavailable` revert; never treat empty data as `true` |
| Testnet log pruning | All verification data lives in contract state via SSTORE2 |
| Slug squatting | First come, first served on testnet; a verified-publisher feature is future work |

Out of scope: device-side secure boot, artifact hosting, and mainnet economics.

## 17. Implementation Phases (UI first)

Effort is in focused hours for one builder. Every phase ends with a commit and a Vercel preview deploy.

### Phase 0: Foundations (≈3 h)
- [x] Run `npx create-qorechain-dapp forrel`. Record what it generates.
- [x] Set up the Next.js App Router workspace (`apps/web`), keeping the scaffold's QoreX/SDK wiring. Add Tailwind and shadcn/ui.
- [x] Set up npm workspaces (`apps/web`, `packages/core`, `packages/cli`, `contracts`), ESLint and Prettier, and the LICENSE.
- [x] Turn the provided Forrel UI samples into design tokens (Tailwind theme and CSS variables, light and dark).
- [x] Define the `ChainClient` interface and types. Create `MockChainClient` with deterministic fixtures: 6 projects, 30 releases, 2 revoked, 1 hash under multiple projects.
- [x] Connect Vercel (preview per branch).
- [x] *Recommended 30-minute risk check:* connect QoreX on Diana and confirm the account is `eth_secp256k1` with a registered ML-DSA-87 key. Don't build anything else on-chain yet.

**Exit:** the app boots at `/` and `/app` with tokens applied, deployed to a Vercel preview.

### Phase 1: Landing page UI (≈5 h)
- [ ] All 9 sections from §10, responsive from 360 px to desktop, light and dark.
- [ ] The inline verify widget wired to `MockChainClient`, with real local hashing in a Web Worker.
- [x] Live strip and Live Proof section wired to mock stats and releases.
- [x] Copy pass for plain language. Open Graph image and meta tags.

**Exit:** the landing page is complete and passes a Lighthouse run (Performance and Accessibility ≥ 90) on the preview.

### Phase 2: App UI on mock data (≈9 h)
- [ ] App shell: top bar, network badge, ConnectButton (mock connected and disconnected), footer.
- [ ] `/app`, `/app/verify`, `/app/r/[hash]`: every verdict state.
- [ ] `/app/projects`, `/app/projects/[slug]`, release detail with the decoded message view.
- [ ] `/app/new` wizard: all 6 steps, the window/key fix-it panels, keyfile download (real encryption in the browser is fine already).
- [ ] Publish flow: all 7 steps, including the signed-message review table and TxStatus states.
- [ ] Keys page: rotate and revoke flows.
- [ ] `/app/how-it-works`.
- [ ] A hidden `/app/dev/states` page that renders every component state for review.

**Exit:** every screen and state in §11 can be clicked through on mock data. UI review against the samples is done.

### Phase 3: Smart contracts (≈6 h)
- [x] `PQC.sol` wrappers, `SSTORE2.sol`, `ForrelRegistry.sol` per §12.
- [x] The Foundry test suite per §12.5, including fuzzing, at 90% or more coverage.
- [x] `script/Deploy.s.sol`. Deploy to Diana and record the address in `deployments/diana.json`.

**Exit:** `forge test` is green and the registry is deployed on Diana.

### Phase 4: Crypto core and the on-chain verification gate (≈4 h)
- [x] `packages/core`: message encoders, streaming SHA3-256, keyfile encrypt/decrypt (scrypt and AES-256-GCM via WebCrypto or `@noble/ciphers`), ML-DSA-87 keygen/sign through a `Signer` interface.
- [x] **Gate:** a script signs a test vector and calls `pqcVerify` on Diana through `eth_call`; the result must be `true`. Try `@qorechain/qoresign` first and fall back to `@noble/post-quantum`. Document the FIPS 204 variant and context string.
- [x] Generate the test vectors and feed them to the Foundry tests too.

**Exit:** a signature produced by the browser and CLI code verifies through the real precompile.

### Phase 5: Live integration (≈6 h)
- [x] `LiveChainClient`: viem reads, QoreX writes, decoded revert errors.
- [x] Window and key checks via `pqcKeyStatus` and the EVM-window REST endpoint. Confirm the endpoint path in the docs and fall back to instructions if it is missing.
- [x] Switch to `NEXT_PUBLIC_CHAIN_MODE=live`. End-to-end in the browser: register → publish → verify → re-check → revoke → rotate.

**Exit:** the full flow works on Diana from the browser, with transaction links.

### Phase 6: CLI (≈4 h)
- [x] All the commands in §14, sharing `packages/core`.
- [ ] An offline `sign` followed by a separate `publish` (shown with the network disabled during signing).
- [ ] `verify` exit codes and `--json` output.
- [x] Publish as `npx`-runnable (a workspace build, or a published npm package if time allows).

**Exit:** a release signed and published by the CLI verifies in the web app, and vice versa.

### Phase 7: Demo data, docs and submission (≈5 h)
- [ ] Seed realistic testnet data:
  - 3 projects and about 10 releases
  - 1 revoked release
  - 1 key rotation via recovery
  - 1 deliberately failed publish with a forged signature (its reverted tx is the "attack" proof)
- [x] README:
  - what it is
  - a 3-minute judge path
  - contract address and every proof tx hash
  - local setup
  - what is and isn't post-quantum
  - credits
- [x] Add `docs/THREAT_MODEL.md`, `docs/message-spec.md` and a featured image.
- [x] A demo video of 3 minutes or less (script in §18).
- [x] Submit the project form with the category, repo, video, image and testnet addresses. **Target: 2 Dec, 12:00 UTC.**

**Exit:** submitted, and the README's judge path tested in an incognito window on a clean machine.

## 18. Demo Script (≤ 3:00)

| Time | Shot |
|---|---|
| 0:00–0:20 | Problem: "Devices trust updates for 10 years; quantum computers break today's release signatures." |
| 0:20–0:50 | Register a project in `/app/new`: keys generated locally, QoreX transaction, explorer link. |
| 0:50–1:20 | Publish v1.0 from the browser: drop the file, review the signed fields, sign, submit. |
| 1:20–1:45 | Verify on the landing page with no wallet → **Verified**. Flip one byte → **Unknown**. |
| 1:45–2:10 | The attack: submit a release with a forged or wrong-key signature → reverted tx on the explorer. |
| 2:10–2:35 | CLI: offline `sign`, then `publish` from "CI"; `verify` exits 0. |
| 2:35–2:55 | Revoke a release → the verdict flips to **Revoked**. "Re-check signature" runs `pqcVerify` live. |
| 2:55–3:00 | Close: "Releases that still verify after Q-Day." Show the repo and contract address. |

## 19. Hackathon Requirement Checklist

- [ ] Original project (Quantum Pass category)
- [x] Scaffolded with `create-qorechain-dapp`, noted in the README
- [x] QoreX connected
- [x] Deployed on the Diana testnet, address in the README
- [x] At least one hybrid-signed transaction (the EVM window opened through QoreX; registration and publishes are EVM transactions sent under such a window)
- [x] Public GitHub repo, MIT or Apache-2.0
- [x] README with dependency credits
- [x] Featured image
- [x] Video of 3 minutes or less
- [x] Testnet addresses listed
- [x] Optional: tick Best AI-Native Build and add `AI_USAGE.md` if AI tools were used substantially

## 20. Risks and Open Questions

| # | Risk or question | Mitigation or decision |
|---|---|---|
| R1 | The `create-qorechain-dapp` template may not be Next.js | Move its wallet/SDK wiring into Next.js; record this in the README |
| R2 | The signing library's ML-DSA-87 variant or context may not match the `pqcVerify` precompile | Phase 4 gate; try both libraries; document the result |
| R3 | The QoreX account type must be `eth_secp256k1` for the EVM lane | Check in the Phase 0 risk check; show a fix-it in the wizard |
| R4 | Opening an EVM window from the browser may not be possible through QoreX | Show the exact CLI command in the fix-it panel |
| R5 | The EVM-window REST endpoint path is unconfirmed | Confirm in the docs during Phase 5; otherwise skip the auto-check and show instructions |
| R6 | Testnet log pruning | Storage-based reads only (SSTORE2) |
| R7 | Gas per publish (~1.3M) exceeds the window's `max-value` | Size the window generously for the demo; the UI shows headroom |
| Q1 | Should the npm package be published under a scope (e.g. `@forrel/cli`)? | Decide in Phase 6; `npx` from the repo is acceptable |
| Q2 | Is a dynamic SVG badge (a serverless route) in scope? | Stretch only, after Phase 7 |
