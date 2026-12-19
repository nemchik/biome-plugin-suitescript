# `minimal` reports only files NetSuite cannot run, and each failure is verified

`minimal` had no recorded purpose: it held an `error` that throws on load, an `error` that fails silently and a `warn` that "NetSuite does not fail on". Its audience is a legacy SDF project, assumed to work, that wants the plugin to stop new mistakes from breaking its account when a script is created or changed, without first cleaning up what already runs. Such a project cannot drop one rule from a preset ([ADR 0013](0013-rule-severity-means-it-breaks-or-it-should-not-be-done.md)), so every finding `minimal` gives must be one the project would have to fix anyway.

## Decision

- **The criterion.** A rule is in `minimal` when it is `error`, never guesses, and reports only code that makes a file **unrunnable** (see the glossary): NetSuite rejects it on upload or SDF deploy, refuses to create a script record from it, or it throws while loading, before any entry point is called. Code that fails only on some paths, or does the wrong thing quietly, is `error` in `recommended`, not `minimal`.
- **Verified, not claimed.** The failure must be shown by a page in `docs/verification/results/`. A source's claim that something fails is not enough: Oracle's MULTIPLE_DEFINE_CALLS upload error, for one, did not happen ([unrunnable-entry-scripts](../verification/results/unrunnable-entry-scripts.md)).
- **Only the declared script type.** A part that depends on the file being an entry script reports only a file that declares `@NScriptType`; it never infers the type. A failure verified for one server script type at upload, at script record creation or while loading counts for every server script type, since NetSuite takes the same steps for each. Client scripts need their own verification.
- **Split, don't stretch.** When only part of a rule is unrunnable, that part becomes a new rule in `minimal`, and the original keeps its name and the rest ([rule-priority.md](../rule-priority.md#splitting-a-rule)).

On a working codebase `minimal` reports close to nothing, so adopting it costs no changes, and it still stops a new file that NetSuite would refuse.

## Consequences

- `minimal` is a strict subset of what `recommended` reports, and grows only with verifications.
- A rule moves into `minimal` only with a results page; the rule's data names it in `verifications`.
- Adding a rule to `minimal` can fail a consumer's CI on a dead or broken file they still keep; the CHANGELOG says so ([ADR 0012](0012-1-0-means-a-stable-surface-adoptable-by-a-legacy-project.md)).
