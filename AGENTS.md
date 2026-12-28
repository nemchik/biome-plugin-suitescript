## Where to look

- `CONTRIBUTING.md`: read it before you change code, a rule or a test, or open a pull request.
- `CODING_STANDARDS.md`: read it before you review a change.
- `docs/verification/results/README.md`, the evidence index: what has been tested on the platform, by module and topic. Start here, not with a text search of the results pages.
- `src/facts/README.md`: the facts about a file that rules read, and how to write a rule or a fact. Start here for a new or moved rule.
- `src/lib/README.md`: the shared helpers by the question they answer. Start here, not with a search for exports.

## Agent skills

### Issue tracker

Issues are tracked in GitHub Issues (`nemchik/biome-plugin-suitescript`) via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-label vocabulary (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

### Workflow

ask-matt maps how the skills chain. It is user-invoked, so the agent reads it as files rather than calling it: its `SKILL.md` and `PHASE-BOUNDARIES.md`, from `.agents/skills/ask-matt/` when this repo carries it, else from the installed `mattpocock-skills` plugin. Read them before the first skill and whenever a skill finishes its job, then end with the next step and the boundary move its tree picks, with the reason. ask-matt lags the skills: before stating what a skill does or skipping a step, read that skill's `SKILL.md`, which wins.

Before `/implement`, `/implement-spec` or `/pr`, run `git fetch` and `git log --oneline HEAD..origin/main`, report any new commits, and ask before merging them in.

To work on branches in parallel, use plain git worktrees: see `docs/agents/worktrees.md`.

### Skills

Oracle's and Matt Pocock's skills are committed in `.agents/skills/` and managed with `npm run skills:*`. See `docs/agents/skills.md`; run `npm run skills:install` after cloning.

## GitHub Actions

Pin each action to its latest stable release (`gh api repos/<owner>/<repo>/releases/latest`); `test/actions.test.ts` enforces the SHA and the semver comment. Tool versions come from `package.json` `devEngines` (Node, npm), mirrored in `.nvmrc` and `.tool-versions`; change them in all three. The CI job that tests against the latest Biome is intentionally unpinned.

Accepting Oracle's SuiteCloud SDK license is the maintainer's act, never an agent's: do not set `SUITECLOUD_CLI_ACCEPT_LICENSE` in a shell or a file. The maintainer authorized the CI jobs that pass `suitecloud-sdk: "true"` to the setup action, and only the setup action sets the variable (ADR 0008); that does not extend to agents or to other jobs.

## Code

Source is TypeScript in `src/` and compiles to `dist/` (gitignored, published). Run `npm run format` before committing; CI runs `biome ci --error-on-warnings` and `tsc`. Never edit a generated file by hand: the manifest and `configs/` come from `npm run build` (except `configs/suitescript2.json`, which is written by hand), the module and typings data from `npm run sync-modules` and `npm run sync-typings`, and the rule pages, their index (`docs/rules/README.md`), the migration table (data in `scripts/rules/<name>.ts`, or at the end of `src/rules/<name>.ts`) and the evidence index from `npm run docs`. The file headers and the CI and tests name each generator, and fail on a hand edit, except `src/lib/modules.ts`, where CI only catches a missing module.

## Rules

Start a new rule with `npm run new-rule -- <ruleName> --tier <1-5>`; its `TODO(new-rule)` placeholders fail `npm test` until a human decides each one.

Before adding or changing a rule, follow `docs/rule-priority.md`: source tiers (Oracle agent skills, then type definitions, then Oracle docs, then SuiteScript-specific rules, then generic JavaScript; the lower tier wins a conflict, and a Tier 0 ADR in `docs/adr/` overrides all of them), and default severity and preset placement. Do not add a generic JavaScript rule unless it explicitly benefits SuiteScript and Biome does not already cover it. Assume SuiteScript 2.1 only, and never document backwards compatibility overrides for 1.0, 2.0 or 2.x. Read Oracle docs and skills in full, with every referenced material, never truncated; WebFetch summarises, so print a help-centre page with `npm run oracle-doc -- <page id or URL>` (any id: `section_`, `chapter_`, `article_`, `part_` ...; the same command works in Git Bash, cmd and PowerShell 7).

## Verification

Oracle's skills, the type definitions and Oracle's documentation contradict each other and sometimes the platform. A claim about what the platform does (what an API accepts or rejects, whether something fails, whether a member exists) needs a verification, which is a test that ran, never a guess or a paraphrase of documentation, or an "unverified" mark.

Read `docs/verification/README.md` before you add or change a rule, research how a module behaves, meet sources that contradict each other, or write or run a probe. It holds the procedure. These limits hold for every task:

- Never run the verification runner's real deploy or cleanup (`--approved`): the commands refuse it without a terminal, so ask the user to run the same command in their own terminal.
- Never accept the SuiteCloud license or set its variable ("GitHub Actions" above), create credentials or touch production for the user.
- A write goes to a writing probe (`@writes`), never a hand-run script, unless the maintainer authorizes a sandbox hand check in that session (ADR 0015).
- Never put an account number, account URL, user, token or real record id in the repository: it is public, so that is a security risk.

## Releases

Publishing uses npm trusted publishing (OIDC) from `.github/workflows/release.yml`; do not add an `NPM_TOKEN`. npm tokens that bypass 2FA lose publishing around January 2027.
