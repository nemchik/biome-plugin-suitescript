# Agents run hand checks only when the maintainer authorizes them

Some claims cannot be settled by a runner probe: whether SDF accepts a file on deploy, how a 2.0 script record runs, what a record or an account preference changes. Spec #192 settled several of these with hand checks an agent ran in the sandbox at the maintainer's request (for example [engine-tagged-2-0](../verification/results/engine-tagged-2-0.md) and [sdf-validate-tags](../verification/results/sdf-validate-tags.md)). Until now no rule said when an agent may do that.

## Decision

- An agent may run a **hand check** in the sandbox (an SDF deploy of a disposable project, creating and deleting records and script records, toggling an account preference and restoring it) only when the maintainer authorizes it in that session. An authorization does not carry over to another session.
- Sandbox only, never production.
- Each hand check is recorded on a results page in `docs/verification/results/`, with its setup and its cleanup (what was created, changed or deleted, and how it was restored).
- Runner probes stay the default: anything a probe can do, including a write (`@writes`, [ADR 0011](0011-suitescript-verify-3-runs-probes-under-execution-roles.md)), goes to a probe. The runner's own deploy and cleanup still need the maintainer at a terminal ([ADR 0007](0007-agents-run-probes-through-a-sandbox-runner.md)).
- Never the SuiteCloud license and never credentials: an agent does not accept the license or create, map or change a certificate, integration or role ([ADR 0008](0008-ci-accepts-the-suitecloud-sdk-license-in-low-risk-jobs.md) unchanged).

## Why

- Some platform behavior only shows on deploy or on a real record, and a hand check by the agent is faster and more exact than relaying steps to the maintainer.
- A per-session authorization keeps the maintainer in control of every change to the sandbox, and the results page makes each one reviewable and repeatable.

## Consequences

- A results page that rests on a hand check says so ("Hand check", not a runner probe), as the pages above do.
- A check left half done (a record not deleted, a preference not restored) is reported to the maintainer at once and noted on its results page.
