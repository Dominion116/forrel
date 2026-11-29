# AI usage

Forrel was built with substantial help from AI tools during the Build Before Q-Day event
(first commit 27 November 2026). This file records the workflow, what AI generated, and what the
human contributed.

## Tools

| Tool | Used for |
|---|---|
| **Claude Code** with Claude Opus 5.5 and Claude Sonnet 5.5 (Anthropic) | The main coding agent: most of the code, contracts, tests, docs, pull requests and debugging |
| **A second AI coding agent** | The `forrel` CLI and release workflow (PR #9), the privacy, terms and docs pages (PR #10), README work, and the registry deployment to Diana |
| **Gemini 4 Hydrogen** (Google) | Image generation: the five landing page and share card illustrations |

Commits written with Claude Code carry a `Co-Authored-By: Claude …` trailer, so `git log` shows
which ones. Commits without it are not necessarily hand-written: the second agent's commits have
no trailer.

## Workflow

1. The work follows a phased plan in [PRD.md](./PRD.md): UI first on mock data, then contracts,
   the crypto core and its on-chain gate, live integration, the CLI and submission. Checkboxes in
   §17 track progress.
2. Standing rules for the agents are in [AGENTS.md](./AGENTS.md): for the web app and packages,
   lint, tests and production builds run on Vercel, not locally; typechecking is local. Foundry
   runs locally because Vercel can't run it.
3. Each milestone went on a branch, then a pull request with a written description, then a merge.
   At the human's request, early history was rebased so each merged pull request shows as three
   commits.
4. The human deployed previews, pasted Vercel build output back to the agent, and tested the app
   in a real browser with QoreX.
5. One agent's work was reviewed by another: Claude Code reviewed PRs #9 and #10 and fixed the
   problems it found in PR #11 (for example a `--version` flag collision in the CLI and a
   deployment file key the CLI read wrongly).

## What AI generated

- **Contracts:** `ForrelRegistry.sol`, the `PQC` and `SSTORE2` libraries, the Foundry tests and
  the deploy script.
- **Core:** message encoders, SHA3-256 streaming, encrypted keyfiles, the `Signer` interface,
  test vectors and the live `pqcVerify` gate script.
- **Web app:** the design tokens, landing page, motion system, every `/app` screen, the mock and
  live chain clients, and the QoreX session handling.
- **CLI, workflow and docs:** the `forrel` CLI, the example GitHub Action, the README, the message
  spec, the threat model, this file, the demo files and scripts, and the featured image (composed
  by script from the Gemini artwork).
- **Starter code:** wallet and SDK wiring, and the EVM window helper, were adapted from
  `create-qorechain-dapp` 0.14.0 (see [docs/scaffold-notes.md](./docs/scaffold-notes.md)). That
  part comes from QoreChain's templates, not from an AI.

## Images

The illustrations in `apps/web/public/illustrations/` (two reaching hands, the guardian statue,
the balance scale and the share-card art) were generated with **Gemini 4 Hydrogen**. Claude Code
wrote the prompts, which are kept in [docs/illustrations.md](./docs/illustrations.md); the human
ran them and chose the results. The site redraws four of them in the browser as a 1-bit dither.
They were then converted to WebP.

## Human contribution

- Chose the product, category and priorities, and directed the work phase by phase.
- Supplied the visual reference for the UI, and made the design calls: for example, allowing
  illustrations, removing the tickers and the logo mark, hiding scrollbars and redesigning the
  mobile hero.
- Set the workflow rules (branch and PR naming, build on Vercel, history layout).
- Generated and selected the images.
- Held every key: the QoreX account, the deployer key and the release keyfiles. Opened EVM
  windows and signed the on-chain actions in the browser.
- Ran the end-to-end test on Diana and recorded the demo video.
- Found the bugs that only showed up in real use, which the agent then diagnosed and fixed.

## Where AI got it wrong

Recorded because it shaped how the project was checked.

- **Key rotation signed with an erased key** ([PR #17](https://github.com/Dominion116/forrel/pull/17)).
  Claude-written cleanup code zeroed the unlocked signing key when the new key was generated. Mock
  mode and type checks did not catch it; the human's live rotation failed with `SignatureInvalid`.
  The contract did its job and rejected it. The fix also verifies each signature locally before
  submitting.
- **Wallet "disconnecting"** ([PRs #12](https://github.com/Dominion116/forrel/pull/12) and
  [#15](https://github.com/Dominion116/forrel/pull/15)). The first diagnosis was incomplete. The
  real cause, found by reading the installed extension, was that a locked QoreX reports no
  accounts.
- **A misleading submit gate** ([PR #16](https://github.com/Dominion116/forrel/pull/16)) hid that
  the EVM window had simply expired.
- **A "successful" redeploy that never ran.** An empty commit was skipped by Vercel, and the agent
  first reported its green check as a deployment.

## How the output was checked

- Foundry tests for the contracts (with mock precompiles), run locally.
- A live gate script that checks signatures against the real `pqcVerify` on Diana.
- Shared test vectors used by both the TypeScript encoders and the Solidity tests.
- Type checks locally and builds on Vercel.
- Manual end-to-end testing on Diana: register, publish, verify, re-check, revoke and rotate,
  with the transactions listed in the [README](./README.md#proof-on-chain).

No external security audit has been done. See [docs/THREAT_MODEL.md](./docs/THREAT_MODEL.md).
