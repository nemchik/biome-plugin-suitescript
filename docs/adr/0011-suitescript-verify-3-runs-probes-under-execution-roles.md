# suitescript-verify 3 runs probes under execution roles

This repository moves from `suitescript-verify` 2.0.0 to 3.0.0. Version 3 changes what ADR 0010 decided about the runner's role, and lets a probe write, which ADR 0007 and ADR 0010 left to a pasted snippet.

## Decision

- **Pin `suitescript-verify` 3.0.0.**
- **The runner's role holds only what logging in needs.** Every deploy writes `customrole_suitescript_verify` with `ADMI_LOGIN_OAUTH2` and `ADMI_RESTWEBSERVICES` only. A probe's `@permission` lines go to an **execution role** for its set instead, so a probe never gets a permission another probe declared. This replaces ADR 0010's "Every deploy writes the runner's role" with the probe permissions in it.
- **Where a probe runs follows from its tags.** A RESTlet probe with no permission and no `@writes` still runs in the runner (up to 300 seconds). A Suitelet probe runs in a slot of the Suitelet host (`_s0` to `_sz`) under its execution role. A RESTlet probe with a permission or `@writes` goes through its slot to the RESTlet host (`customscript_suitescript_verify_rh`), with a 45 second cap.
- **Probes that import `N/https` declare `@writes`.** The package classes `N/https` as a writing module and refuses a probe that imports it without `@writes` or a level above `VIEW`. `https-default-content-type` and `https-request-suitelet` write nothing in the account, but declare it to deploy. That puts them on the scratch-only execution role, which holds Documents and Files (`LIST_FILECABINET`) and the scratch record type at FULL: a wider grant than they need, accepted because the package gives it to every writing probe.
- **A write goes to a writing probe**, not a hand-run snippet, when a RESTlet or a Suitelet can make it. A writing probe gets the scratch area and needs the stronger approval at deploy: the maintainer types the highest declared level word (`WRITES` here) instead of `DEPLOY`. (Probes added since declare permissions at `FULL`, so the word can now be `FULL`; the dry run names it.)

## Why

- A probe's result depended on every other probe's permissions while they shared the runner's role. One role per set keeps a negative-permission result honest: the output's `permissions` object shows what the role held.
- The allowlist and the separate approval keep ADR 0007's guardrail ("A probe that writes needs a separate one") in code.

## Consequences

- The keys 2.0 wrote to the runner's role (here `ADMI_CUSTOMSCRIPT`, from `script-note-read`) stay until the maintainer deletes them by hand, since SDF cannot remove a permission. `doctor` warns about them only when the runner's token can read the role's permissions; in this sandbox it cannot, so check by hand.
- The first 3.0 deploy rewrites `customdeploy_suitescript_verify_sl` as slot 21, switched off. It is not switched off by hand.
- `script-note-read`, `https-default-content-type` and `https-request-suitelet` now run under an execution role in the RESTlet host, not the runner, so their results pages need a rerun before they count as evidence under 3.0. (All three were rerun on 2026-12-11, and their results held.)
- Deploy from the main checkout each time: the deploy finds retired execution roles in the gitignored generated `Objects` folder, so a fresh checkout leaves old ones active.
