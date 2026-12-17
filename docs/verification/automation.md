# Automated verification

An agent can run a [probe](../../GLOSSARY.md) in a NetSuite **sandbox** without a human pasting a snippet into a browser. The tooling is the [`suitescript-verify`](https://github.com/nemchik/suitescript-verify) package, a pinned dev dependency ([ADR 0009](../adr/0009-the-verification-tooling-is-a-separate-package.md)); the decision and guardrails are in [ADR 0007](../adr/0007-agents-run-probes-through-a-sandbox-runner.md), the move to version 2 is [ADR 0010](../adr/0010-suitescript-verify-2-writes-the-runner-role-and-hosts-suitelet-probes.md), and to version 3 [ADR 0011](../adr/0011-suitescript-verify-3-runs-probes-under-execution-roles.md). This repository keeps its probes, results pages, contradictions and tags.

The installed package's guide is the command reference and the setup and pitfalls guide, for the version this repository pins. `npm run verify -- guide <name>` prints one file (`agents`, `probes`, `troubleshooting`, `setup`, `deploy`, `suitelet-probes`, `verification-method`; no name prints the README). `agents`, `probes` and `troubleshooting` hold every lesson that applies to any project: read them before writing probes. None of this runs in `npm test` or CI, except the link checks in `test/verification.test.ts`, and none of it is published in this repository's package.

## Commands

`npm run verify -- <command>` runs the package bin from the repository root.

| Command                                           | Does                                                                                                                                                                                                                        |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run verify -- doctor`                        | Read-only checklist, ending with the deployed runner's self-check. For each failing step it prints what to do next.                                                                                                         |
| `npm run verify -- guide [name]`                  | Prints the installed package's README, or one guide file by name.                                                                                                                                                           |
| `npm run verify -- setup`                         | Guided setup, in the user's own terminal. It skips each step `doctor` already passes.                                                                                                                                       |
| `npm run verify -- certificate`                   | Generates the two key pairs and saves their paths to `verification/.env.local`.                                                                                                                                             |
| `npm run verify -- passkey`                       | Generates the CLI passkey and saves it to `verification/.env.local`.                                                                                                                                                        |
| `npm run verify -- env set NAME=value`            | Saves one value to `verification/.env.local`.                                                                                                                                                                               |
| `npm run verify -- setup-ci`                      | Registers the SDF credentials with the SuiteCloud CLI.                                                                                                                                                                      |
| `npm run verify -- deploy`                        | Generates the runner and **dry-runs** it. Add `--approved` to deploy: you run it in your own terminal and type the word the dry run names (`VIEW` when no probe writes, else the highest declared level, such as `WRITES`). |
| `npm run verify -- run <slug> [--draft]`          | Runs one probe. `--draft` writes the results page if it does not exist yet.                                                                                                                                                 |
| `npm run verify -- run <slug> --param name=value` | Passes a validated data parameter to a probe that declares `@param <name> <pattern>`.                                                                                                                                       |
| `npm run verify -- cleanup`                       | Dry-runs turning the runner off. Add `--approved` to do it and type `CLEANUP`.                                                                                                                                              |

## Configuration

The committed `verification/.env` holds layout keys only (probes in `verification/probes`, results in `docs/verification/results`, the generated SDF project in `verification/sdf`, which is gitignored) and registers this repository's own probe tags with `SUITESCRIPT_VERIFY_EXTRA_TAGS=contradiction,rule,tooling`. Credentials, ids, key paths and the passkey go in the gitignored `verification/.env.local`, never in a committed file. The accepting of Oracle's SuiteCloud license is the maintainer's (AGENTS.md, ADR 0008).

## Writing a probe

A probe is `verification/probes/<slug>.js`. Besides the package's tags (`@scriptType Restlet` or `@scriptType Suitelet`, `@param`, `@permission`, `@writes`, `@timeout`) it uses this repository's:

| Tag              | Meaning                                                                                                  |
| ---------------- | -------------------------------------------------------------------------------------------------------- |
| `@contradiction` | A contradiction id from [`contradictions.md`](contradictions.md). Repeat it for several.                 |
| `@rule`          | A rule name from `src/rules/`. Repeat it for several.                                                    |
| `@tooling`       | For a probe that verifies the tooling itself. A probe needs a `@contradiction`, a `@rule` or `@tooling`. |

`npm test` checks that every probe has a results page linking it (a probe written for a deploy that has not run yet is listed in `verification/awaiting-first-run.txt` instead, until its results page lands and its line is deleted), that cited ids and rules exist, that no `TODO(verify)` is left, and that probes contain no identifier. A probe that settles a contradiction should also commit `<slug>.expect.json`, so `run` reports drift (exit code 2) on a later NetSuite version.

A probe that needs a record or setup permission declares it with `@permission <permkey> VIEW`; the next deploy writes it to the probe's execution role, and the probe then runs in a slot (and, for a RESTlet probe, the RESTlet host) instead of the runner. Never ask for a permission to be added to a role by hand: no deploy removes it, and the probe would depend on a role nobody can read from the repository.

A probe that imports a writing module (such as `N/https`, `N/email`, `N/file` or `N/task`) or makes a write no permission shows declares `@writes`; that, or a `@permission` level above `VIEW`, makes it a writing probe ([ADR 0011](../adr/0011-suitescript-verify-3-runs-probes-under-execution-roles.md)). The package refuses an unknown module; relay the issue link it prints to the user.

### Engine report

A probe whose result could differ between SuiteScript 2.0 (Rhino) and 2.1 (GraalJS) reports which engine ran it, as an `engine` key with this shape, so results pages compare across probes:

```js
t("engine", () => ({
    graal: typeof Graal,
    guess:
        typeof Object.prototype.toSource === "function"
            ? "2.0"
            : typeof Promise === "function"
              ? "2.1"
              : "unknown",
    promise: typeof Promise,
    toSource: typeof Object.prototype.toSource,
}));
```

The fingerprints are the candidates in [the 2.0 and 2.1 research](../research/suitescript-2-0-vs-2-1.md) ("Engine fingerprint candidates"), all **unverified** until the first batch runs: `Object.prototype.toSource` is expected in Rhino only, `Promise` in 2.1 only, and `Graal` is GraalJS's own global. `guess` is a guess from them, not a documented API. `runtime.getCurrentScript().apiVersion` names the entry script's version (the runner's), not the probe module's, so it is not part of the report. A Suitelet probe that writes its own response puts the same object in its JSON body; a 2.0-tagged probe computes it in ECMAScript 5 ([engine-tagged-2-0](../../verification/probes/engine-tagged-2-0.js)).

## After a deploy

Run `npm run verify -- doctor`. Its last step asks the deployed runner and the Suitelet host for their version, build fingerprint, probe list and role permissions, and says "Redeploy" when they differ from this checkout. If it fails, no probe result means anything. It replaced this repository's `probe-zero` (ADR 0010).

## Role and script ids

This repository uses the package defaults: the runner is the RESTlet `customscript_suitescript_verify_rl`, the Suitelet host beside it is `customscript_suitescript_verify_sl` (slots `customdeploy_suitescript_verify_s0` to `_sz`), the RESTlet host is `customscript_suitescript_verify_rh`, and the runner's role is `customrole_suitescript_verify`. Every deploy writes that role with Log in using OAuth 2.0 Access Tokens and REST Web Services at Full and nothing else, and one execution role per distinct set of declared permissions. The SDF login deploys as Administrator, which has the Bulk Manage Roles permission a role object needs; it must never be the runner's role, which a deploy rewrites. A certificate mapping cannot move to another role, so a role change needs a new key pair and a new mapping. A sandbox refresh clears the mappings and, presumably, the deployed runner.

## Lessons specific to this repository

1. **Probes are linted by CI (`biome ci --error-on-warnings`).** A probe that deliberately does what a rule forbids (`instanceof Array` in [global-tostring](results/global-tostring.md)) needs a `// biome-ignore lint/...: <why>` comment, and a probe written from a script on Windows needs `npm run format` for its line endings. Run `npx biome ci --error-on-warnings` before committing, not just `npm test`.

2. **The statuses in `contradictions.md` are `unverified`, `verified` and `not testable`** and `npm test` rejects anything else. Put a caveat ("RESTlet only", "partly") in the decision text, and leave the tracking issue open if part of the claim is untested.

3. **A probe with volatile output has no `expect.json`, and a new probe has none until its first run.** The drift check compares the whole output, so a count that changes on every run (as in [script-note-read](results/script-note-read.md)) cannot have one, and a probe written before it has run cannot guess one. Write the file from the first run's output, or say on the results page why there is none.

4. **`verification/.env.local` is gitignored, so a git worktree does not have it.** `doctor`, `deploy` and `run` fail there. Run them from the main checkout (merge the probes into the branch you run from first), and a probe added after a deploy needs a new real deploy before `run` can find it. Deploying from the main checkout also matters because the deploy retires execution roles it finds in the gitignored `verification/sdf` folder.

5. **The old hand-built role hid missing permissions.** Under the role 2.0's deploy wrote, a SuiteQL query on `scriptnote` answered `Record 'scriptnote' was not found.`, a missing permission worded as a missing table; [script-note-read](results/script-note-read.md) declares SuiteScript for it, which 3.0 writes to its execution role. After a role change, rerun every probe, not only the ones with an `expect.json`.

6. **An agent's isolation worktree can be refused on Windows as a `core.worktree` redirect.** Claude Code refused every subagent of a batch ("git resolves its working tree to ... (a core.worktree redirect, or a checkout discovered above it)") when no `core.worktree` was set: the session path began with `c:\`, git reported `C:/`, and the drive letter's case alone read as a redirect. Each refused agent left a locked stub under `.claude/worktrees/` to remove by hand with `git worktree remove -f -f` and `git worktree prune`. Create worktrees with plain `git worktree add` and hand each agent its absolute path instead; the commands are in [docs/agents/worktrees.md](../agents/worktrees.md#an-agents-isolation-worktree-is-refused). Probe deploys and runs still go from the main checkout (lesson 4).

7. **The formatter and linter rewrite ECMAScript 5 into ES2015.** A probe tagged `@NApiVersion 2.0` (or untagged, as [engine-tagged-2-0](../../verification/probes/engine-tagged-2-0.js) and [engine-untagged](../../verification/probes/engine-untagged.js) are) must stay ECMAScript 5, since upload validates a 2.0 file with 2.0 syntax rules and one failing file fails the whole deploy. `npm run format` turned its `function` expressions into arrow functions (`useArrowFunction` is a safe fix) and adds a trailing comma to any call it wraps over several lines (ES2017). Such a probe carries `// biome-ignore-all` comments for `useArrowFunction` and `useTemplate` and keeps every call on one line; check it by eye after formatting.

8. **A probe that runs one snippet with and without `'use strict'` gives each run its own global name.** [strict-mode](../../verification/probes/strict-mode.js) first assigned the same undeclared name in both: the sloppy run created the global, so the strict run wrote to an existing property and could not throw its `ReferenceError`, which hid the result it was written for and cost a rerun (#228).

9. **Never return a Record, or anything serialised from one.** SuiteScript setters (`setValue`, `setSublistValue`, `selectNewLine`, `insertLine` and the like) return the record for chaining, so a probe that returned what a setter gave sent the whole serialised journal. The `run` scrubber replaced only the account id: the running user's and role's internal ids, subsidiary, department and period ids and account-specific `custbody_*` field ids all reached the draft page, which had to be deleted (#228). Return only the plain values a case needs (a field value, a line count, an error's name and message), and map a record to a label such as `"returned the record"`. `test/probes.test.ts` runs the record probes against stubs whose setters return the record.

10. **A heavy SuiteQL query in a permissioned or writing RESTlet probe times out every time, not by chance.** Unbounded `COUNT(*)` scans over `transactionline` in a populated sandbox failed with `the Suitelet host call failed: SSS_REQUEST_TIME_EXCEEDED` after about 48 s, on the run and on the retry, since such a probe gets about 45 s through its slot (#228). Bounding them to the newest 500 ids found with `MAX(id)` timed out the same way after about 45 s, since the bound itself needs a heavy query. Pick a few ids with one `ROWNUM` query, filter every other query to them with `IN (?, ...)`, avoid `MAX()` and `COUNT(*)` over large tables, and give the probe a time budget that skips what is left so a slow query still returns the rest. That design finished on the rerun (its queries took about 5 s in all), but its one `ROWNUM` pick drew five transactions of a single type, so every `DISTINCT` and `GROUP BY` comparison in [suiteql-transaction-lines](../../verification/probes/suiteql-transaction-lines.js) returned one row and showed nothing. A probe that compares groupings picks per type (one small `WHERE t.type = ? AND ROWNUM <= N` query for each type it has VIEW on) and reports the picks per type and how many types they span, so the page can show the comparison means something. The per-type picks (three each of sales orders, invoices and journals) finished on the next rerun in about 5 s and showed the comparison ([suiteql-transaction-lines](results/suiteql-transaction-lines.md)).

11. **Saving a `.js` file in the scratch area needs Allow JS / HTML Uploads.** The scratch area's Documents and Files at `FULL` let a probe save other files, but every `.js` save threw `INSUFFICIENT_PERMISSION: You need the 'Allow JS / HTML Uploads' permission` at 2026.2 (#228). Declare `@permission ADMI_ALLOW_JS_HTML_UPLOAD FULL` on a probe that saves a `.js` or HTML file; `test/probes.test.ts` checks it.

12. **An API secret restricted to the runner's scripts is not readable by a probe.** [crypto-api-secret](results/crypto-api-secret.md) restricted `custsecret_bps_crypto_probe` to `customscript_suitescript_verify_rh`, then to `_rh` and `_sl`: every use threw `AN_ERROR_OCCURRED_WHILE_DECRYPT_SECRET`, the same as a missing secret, and cost two reruns (no redeploy) at 2026.2 (#228). Only **Allow For All Scripts** (domain still restricted to an invalid one) let it decrypt; turn it off again after the run. Which script id the restriction checks for a probe is a thing to investigate.

13. **Hand checks with SDF: give each file its own object.** `suitecloud project:validate` passed 15 files that no object referenced with 0 errors and 0 warnings, naming none of them: it does not check a file no object references (#228). To see how upload treats a file, deploy it with a disposable script object of its own, one at a time, and read the script record back.

14. **SDF limits met while building those objects.** A script id is at most 40 characters, the `customscript_` prefix included. A `customglplugin` object needs the `CUSTOMGLLINES` feature declared as required in `manifest.xml` (#228).

15. **Cleaning the sandbox after hand checks.** A plug-in script record (Custom GL Lines) cannot be deleted from its script page: Delete does nothing. Delete it from its plug-in page (`plugin.nl`) in edit mode instead; an enabled implementation must be disabled first, before its deployment is deleted (lesson 19). `N/file` is not available in the browser, so delete File Cabinet files with the folder's "Delete Files" bulk view; a file a script record uses cannot be deleted until the script is gone. Script records cannot be deleted with `N/record` (`RECORD_CANNOT_BE_CREATED_OR_DELETED`), so use the record's Delete button; deployments and folders delete fine with `N/record` from the console of any record page that loads `require`, such as a new journal (#228).

16. **`run --draft` does not overwrite an existing draft.** Move the old page aside before rerunning a changed probe, or the results stay stale (#228). It is tracked for the package in [suitescript-verify#137](https://github.com/nemchik/suitescript-verify/issues/137).

17. **Never name a JSDoc tag in a hand-check file's description.** SDF reads the first `@NScriptType` in the block, even mid-sentence, so a description such as "a lower-case @NScriptType value" is read as the tag: it made [sdf-validate-tags](results/sdf-validate-tags.md) report a false "SDF rejects `suitelet`", and failed all 48 objects of the first #192 value-case run ([nscripttype-value-case](results/nscripttype-value-case.md)). `@NApiVersion` is read the same way: a description line mentioning it above the real tag made SDF treat every file of a #192 hand check as SuiteScript 1.0 (`ERROR: The object field defaultfunction is missing.`, [script-record-api-version](results/script-record-api-version.md)). Write "the script type value" or "the version tag" instead.

18. **More cleanup after hand checks (#192).** A file's edit page has no Delete button and `N/record` cannot delete a `file` (`INVALID_RCRD_TYPE`): use the folder's Delete Files view, or post the file's edit form with `delete_media=Delete`, which deletes one file without the folder page (batch 5). A custom plug-in type deletes from its own page in edit mode, after its implementations are deleted from theirs. Posting a record page's own form with `delete=Delete` and `redirect: 'manual'` deletes a script record in a second or two instead of waiting about 40 seconds for the script list to load.

19. **Custom GL Lines plug-ins and other hand-check traps (#192, batch 3).** A newly SDF-deployed Custom GL Lines implementation does nothing until it is configured (its page's Configure button: transaction types, subsidiaries, accounting books) and enabled on Manage Plug-In Implementations, where it starts unchecked; a later SDF redeploy keeps both. An enabled implementation cannot be deleted (`You must disable the Custom GL Lines Plug-in Implementation before you can delete it.`), and deleting its deployment first hides it from Manage Plug-In Implementations, so it can no longer be unchecked there, and `N/record` cannot recreate a plug-in deployment (`YOU_CANNOT_SUBMIT_A_PLUGIN_DEPLOYMENT`). Re-saving Manage Plug-In Implementations unchanged then treated the hidden implementation as disabled and let it be deleted; the right order is uncheck it there, then delete the implementation, then the rest. A `custpage` credential or secret key field added in a test user event's `beforeLoad` makes every save of that record type require it, even a RESTlet's `record.create` and `save`: limit hand-check user events to the `USER_INTERFACE` context. A single page application deletes cleanly from its SPA page (the record, its folder and files together). SDF uploads files without checking their `@NScriptType` (a file tagged `Bogus` deploys): only script objects judge the tag, so test a tag through a script object or a File Cabinet upload ([spa-client-script-type](results/spa-client-script-type.md)). The 2.0 side of a hand check needs "Execute SuiteScript 2.0 Server Scripts as 2.1" unchecked; with it checked a 2.0 server script runs as 2.1 ([engine-20-to-21-switch](results/engine-20-to-21-switch.md)): check it before and after any run that toggles it.

20. **File Cabinet uploads and `require` in the UI (#192, batch 4).** The File Cabinet's New File page ignores a `?folder=` URL parameter: set the hidden `folder` input before Save, or a real click alerts "You must provide a folder before submitting this form." and a post of the form data returns HTTP 500 "An unexpected error has occurred". The home dashboard has no `require`; resolve a Suitelet URL there with `nlapiResolveURL("SUITELET", ...)`, or use a record page for `N/` modules ([apiversion-tag-in-library-body](results/apiversion-tag-in-library-body.md)).

21. **Replacing files and reading versions in hand checks (#192, batch 5).** To replace a File Cabinet file in the UI, set the `mediafile` input on the file's edit page (with a `DataTransfer`), click Save and accept "The selected file will overwrite the existing file cabinet file." (and "The record has not changed." if asked). In Git Bash, `suitecloud object:import --destinationfolder /Objects` has its path rewritten: prefix the command with `MSYS_NO_PATHCONV=1`. An SDF object that references a file needs the file in `deploy.xml` (`The file reference ... is missing in the project`), and a deploy uploads only files whose content changed. A script record's version is SuiteQL's `script.apiversion`; saving its file, the record or its SDF object re-detects it from the file's tag ([script-record-api-version](results/script-record-api-version.md)).

When you hit a problem that is not specific to this repository, open an issue or pull request in the [suitescript-verify](https://github.com/nemchik/suitescript-verify) repository so it ships in the package guide (where "Adding a lesson" in `guide/troubleshooting.md` says); add one that is, here, in the same pull request, and correct an entry that proves wrong. Never put an account number, id, token or real record id in it.

## Not automated yet

- Probes whose claim depends on a script type other than a RESTlet or a Suitelet (Map/Reduce, Scheduled, User Event, Client). Prompt the user ([`README.md`](README.md)).
