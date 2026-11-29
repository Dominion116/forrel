# Demo release files

These are the exact bytes used with the `forrel-demo` project on Diana. Forrel stores only
hashes, so the files are provided here. `.gitattributes` stops Git from changing their line
endings; opening and re-saving one changes its hash.

**To download one:** open it on GitHub and use **Download raw file**, or clone the repository. Do
not copy and paste the text.

## Check them

Drop a file on https://forrelonq.vercel.app/app/verify (no wallet), or from a clone after
`npm install`:

```bash
node packages/cli/bin/forrel.mjs verify demo/releases/v1.0.0/forrel-cli-v1.0.0.txt
```

| File | SHA3-256 | Expected verdict | CLI exit code |
|---|---|---|---|
| [`v1.0.0/forrel-cli-v1.0.0.txt`](./releases/v1.0.0/forrel-cli-v1.0.0.txt) | `0xf255329989d4e1d157b74a0689afb3b3000e9f23bb47f830e102661b129952e1` | **Revoked** (key compromised, a demo revocation) | 2 |
| [`v1.0.0/forrel-cli-v1.0.0-tampered.txt`](./releases/v1.0.0/forrel-cli-v1.0.0-tampered.txt) | `0x6c2721c3f3c0392986d8d30402ab9e901158af306300c3debaea3fa756c8cf4a` | **Unknown** (never published) | 1 |
| [`v1.0.1/forrel-cli-v1.0.1.txt`](./releases/v1.0.1/forrel-cli-v1.0.1.txt) | `0x36d8e3a12bd26eb8007f0292fe49156c837155ba0bb17d511c680799856f45a0` | **Verified** (key epoch 2) | 0 |
| [`v1.0.1/forrel-cli-v1.0.1-tampered.txt`](./releases/v1.0.1/forrel-cli-v1.0.1-tampered.txt) | `0xc0d15b02df8175f4cd0140bf1fbd0b4a6f46b3b3edc67f778d94a67195a8213c` | **Unknown** | 1 |

## How v1.0.1 was published

Published from the web app with the epoch 2 key: [`0x08f197c1…15f966`](https://explore.qore.network/tx/F7822144A9737799BE952585BEDA68B0FFEEEEAE861B04A1C6A9DB2AA8AFAC60) (block 10,983,076, seq 2).

The steps below are kept for reference. v1.0.1 can't be published again: a version is accepted once per project.

## Publish v1.0.1 (maintainer only)

This signs with the **epoch 2** key. The key that signed v1.0.0 was rotated out.

**Before you start**

1. `npm install` has been run.
2. You have `forrel-demo.signing.epoch2.forrel-key.json` (fingerprint `0xcf027c349d8bc5b7`) and its
   passphrase. Never copy a keyfile into this repository.
3. `contracts/.env` has the `PRIVATE_KEY` that pays gas.
4. An EVM window is open with at least 1 transaction left:
   ```bash
   npm --workspace=@forrel/contracts run window -- status
   npm --workspace=@forrel/contracts run window -- open    # only if it is not usable
   ```
   You can also open the window in QoreX.

**Option A: the CLI (recommended).** It also demonstrates offline signing followed by a separate
publish. In PowerShell, from the repository root:

```powershell
powershell -ExecutionPolicy Bypass -File demo\publish-v1.0.1.ps1
```

Pass `-KeyFile <path>` if the keyfile is not in your Downloads folder. The script signs with no
network access (`--seq 2`), asks before sending, publishes, then verifies. To do the signing step
with your network adapter switched off, run the commands by hand:

```powershell
# Offline
node packages\cli\bin\forrel.mjs sign demo\releases\v1.0.1\forrel-cli-v1.0.1.txt --project forrel-demo --version 1.0.1 --notes demo\releases\v1.0.1\release-notes.md --key "$HOME\Downloads\forrel-demo.signing.epoch2.forrel-key.json" --seq 2

# Back online
$env:FORREL_SUBMITTER_KEY = "<your gas payer key>"   # do not save this in a file or script
node packages\cli\bin\forrel.mjs publish demo\releases\v1.0.1\forrel-cli-v1.0.1.txt.forrel.json
Remove-Item Env:FORREL_SUBMITTER_KEY
node packages\cli\bin\forrel.mjs verify demo\releases\v1.0.1\forrel-cli-v1.0.1.txt
```

Typing a key at the prompt can leave it in your shell history; the script avoids that.

**Option B: the web app.** Open `/app/projects/forrel-demo/publish`, load the epoch 2 keyfile, drop
`forrel-cli-v1.0.1.txt`, enter version `1.0.1`, paste the release notes, review, sign and submit.

`--seq 2` is correct while `forrel-demo` has one release. If anything else is published first, use
the project's next sequence number.

**After publishing**

1. Check that the web app shows **Verified** for `forrel-cli-v1.0.1.txt`.
2. Add the transaction hash to the proof table in the [README](../README.md#proof-on-chain), and
   change the v1.0.1 rows above and in the README to **Verified**.
3. The `.forrel.json` bundle holds no secrets. Commit it if you want judges to inspect it.

## The attack proof (optional, recommended)

Shows the registry rejecting a release signed by the wrong key.

```bash
npm --workspace=@forrel/contracts run attack              # free dry run: SignatureInvalid
npm --workspace=@forrel/contracts run attack -- --send    # leaves a reverted transaction on the explorer
```

`--send` needs an open window and uses one of its transactions. The transaction is **meant** to
fail. Already done once: see the attack row in the README's proof table.
