# Forrel threat model

Scope: `ForrelRegistry` on QoreChain Diana (testnet, chain 9800), the web app, and the `forrel`
CLI. Device-side secure boot, artifact hosting and mainnet economics are out of scope. The code
has had no external security audit.

## What a "Verified" verdict means

The exact bytes you checked have a SHA3-256 digest that was published under a project, with an
ML-DSA-87 signature from that project's signing key at the time, which `pqcVerify` accepted
on-chain, and that release has not been revoked.

It does **not** mean that the project belongs to who you think it does, or that the file is safe.
You must get the project slug from a source you trust. Slugs are first come, first served.

## Assets and keys

| Key | What it can do | Where it lives |
|---|---|---|
| Release signing key (ML-DSA-87) | Publish, revoke, and rotate to a new signing key | Encrypted keyfile (scrypt + AES-256-GCM) held by the maintainer |
| Recovery key (ML-DSA-87) | Rotate to a new signing key, nothing else | Encrypted keyfile, meant to be kept offline |
| Project owner account (QoreChain) | Registers the project and can transfer `owner` (a label; no signing power) | QoreX |
| Submitter EVM key | Pays gas. Grants no authority over any release | QoreX, or `FORREL_SUBMITTER_KEY` in CI |

## Threats and mitigations

| Threat | Mitigation |
|---|---|
| A quantum attacker forges a release signature | Release authority is ML-DSA-87 only, checked on-chain by `pqcVerify` (`0x…0a01`) |
| A stolen classical EVM key | `publish`, `rotateKey` and `revoke` take their authority from the ML-DSA-87 signature, not `msg.sender`. The key can pay gas or transfer the `owner` label (if it is the owner), but cannot sign |
| Replaying a publish | The message binds `seq`, which must equal the project's next sequence number; a version can be used once per project |
| Replaying a rotation | The message binds the current `keyEpoch` and `viaRecovery` |
| Replaying a revocation | It binds `releaseId` and `reason`, and a release can only be revoked once |
| Replay on another chain or deployment | Every message binds `chainId`, the registry address and a per-action domain string |
| Changing the file, version or notes after signing | All are bound through `artifactHash`, `keccak256(version)` and `metaHash` |
| Front-running or relaying a signed bundle | Harmless: whoever submits it can only publish exactly what was signed. The bundle holds no secrets |
| A download page swaps the file and its checksum | The user hashes the file locally; the verdict comes from the chain |
| An inactive or missing precompile | Calls revert with `PrecompileUnavailable`; empty return data is never read as `true` |
| An owner without a post-quantum key | `registerProject` requires `pqcKeyStatus` to report a registered, possession-proven ML-DSA-87 key |
| Pruned testnet logs | Keys, signatures and rotation history are in contract state (SSTORE2 and storage) |
| A tampered web app lies about a verdict | `forrel verify` checks independently with `eth_call`, and the contract's `recheck(releaseId)` re-runs `pqcVerify` for anyone |

## When keys are compromised

- **Signing key stolen.** The attacker can publish and revoke, and can also rotate the project to
  their own key. The maintainer recovers by rotating with the recovery key, then revoking the bad
  releases with the new key.
- **Rotation does not revoke anything.** Releases signed by an old key stay "Verified" until they
  are explicitly revoked. Revocation is signed with the *current* key.
- **Recovery key stolen.** This is the worst case. The holder can take over the signing key, and the
  contract has **no way to replace the recovery key**. Keep it offline. A project in this state
  should be abandoned for a new slug.
- **Both keys lost.** The project is frozen. Existing records stay verifiable.

## Residual risks and known limits

- **The web app is trusted code while a keyfile is open.** Keys are decrypted in the browser, so a
  compromised deployment or a malicious browser extension could steal them. The app does not yet
  send a Content-Security-Policy header. For high-value keys, sign with the CLI on an offline
  machine (`forrel sign --seq`) and publish the bundle separately.
- **Memory wiping is best effort.** Secret buffers are zeroed after use, but JavaScript cannot
  guarantee that no copies remain.
- **Passphrase strength.** A weak passphrase on a leaked keyfile can be guessed offline.
- **The account transport is hybrid or classical.** The EVM transaction signature itself is
  classical. QoreChain gates it behind an authorisation window opened with a hybrid signature, and
  it cannot forge Forrel release authority.
- **Slug squatting and look-alike slugs.** There is no verified-publisher identity.
- **RPC trust.** The web app and CLI believe the RPC endpoint they query. Point the CLI at your own
  node with `--rpc` if that matters.
- **Testnet.** Diana state may be reset, and `pqcVerify` is not available on mainnet.
- **Test coverage of the precompiles.** Foundry tests use mock precompiles. Real ML-DSA-87
  verification is exercised by the live gate script and by transactions on Diana
  (see [message-spec.md](./message-spec.md)).
