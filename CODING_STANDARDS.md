# Coding standards

For the Standards axis of a code review. It points to where this repository's standards live and lists what tests and CI already enforce. Each bullet names its source; read the source before you judge a change against it.

## Standards sources

- [AGENTS.md](AGENTS.md), "Code": a generated file is never edited by hand; its generator and header say which. Applies to any change that touches a generated file.
- [AGENTS.md](AGENTS.md), "GitHub Actions": action pins, tool versions and the SuiteCloud license. Applies to a change under `.github/` or to `devEngines`.
- [docs/rule-priority.md](docs/rule-priority.md): source tiers, rule names, severity, preset placement, native Biome rules and the contradiction policy. Applies to a rule added or changed.
- [docs/verification/README.md](docs/verification/README.md): when a platform claim needs a verification, that a claim is as wide as its test, and what a results page holds. Applies to a rule, doc or pull request body that says what NetSuite does: open the page each claim names and compare.
- [docs/verification/automation.md](docs/verification/automation.md): how probes run and the lessons learned. Applies to a probe or runner change.
- [ADR 0005](docs/adr/0005-guessing-rules-are-in-no-preset.md): a rule that guesses is in no preset. Applies to a rule's preset.
- [ADR 0012](docs/adr/0012-1-0-means-a-stable-surface-adoptable-by-a-legacy-project.md): what 1.0 means and which changes are major or minor. Applies to a rule, config or preset removed or renamed, and to the commit type.
- [ADR 0013](docs/adr/0013-rule-severity-means-it-breaks-or-it-should-not-be-done.md): what a severity means. Applies to a rule's level.
- [ADR 0014](docs/adr/0014-tag-checks-are-rules-and-the-cli-is-retired.md): tag checks are rules. Applies to a change that checks JSDoc tags.
- [ADR 0015](docs/adr/0015-agents-run-hand-checks-only-when-the-maintainer-authorizes-them.md): hand checks need the maintainer's authorization. Applies to a verification run outside a probe.
- [ADR 0018](docs/adr/0018-native-biome-rules-come-first.md): native Biome rules come first. Applies to a rule added, and to a native rule in a config.
- [ADR 0019](docs/adr/0019-preference-rules-say-why-they-exist.md): a preference rule is in `strict` only and says why it exists. Applies to a `prefer...` rule.
- [ADR 0021](docs/adr/0021-rules-read-shared-facts-about-the-file.md) and [src/facts/README.md](src/facts/README.md): how a rule and a fact are written. Applies to a new rule, a rule moved to facts, and a fact.
- [CONTRIBUTING.md](CONTRIBUTING.md): adding or changing a rule, commits and pull request titles, and the evidence map. Applies to every pull request.
- [GLOSSARY.md](GLOSSARY.md): the terms used across the code. Applies to a new or renamed term.

## Already enforced, skip these

Do not re-run these by hand; a failing one fails `npm test` or CI.

- Account numbers, hosts, tokens and emails in probes and results pages: `test/verification.test.ts`.
- Characters that are not typed on a keyboard in any tracked file: `test/keyboard-characters.test.ts`.
- The rule pages and their index (`docs/rules/README.md`) in sync with the rules, and each description within the limit: `test/docs.test.ts`.
- The evidence index (`docs/verification/results/README.md`) in sync with the results pages and what cites them: `test/verification.test.ts`.
- A rule's data in one place, and not in the published files: `test/rule-registry.test.ts`, `test/published-files.test.ts`.
- Every module of `src/facts` and `src/lib` listed in the `README.md` of its folder, and every listed one exists: `test/lib-readme.test.ts`.
- A rule over facts has no `defineRule`, `registerDiagnostic` or query, holds its data and lints long code in time: `test/facts.test.ts`. Not checked: that a moved rule added its own long shape there.
- Every rule the README and the guides name exists: `test/readme.test.ts`.
- Biome accepts every sample config in the README and the guides: `test/sample-configs.test.ts`.
- The 2.0 upgrade table lists every 1.x rule that is gone, and only current names replace them: `test/upgrading.test.ts`.
- The ESLint migration table in sync with the rules: `test/migration.test.ts`.
- Generated files in sync (`biome-manifest.json`, the preset configs in `configs/`): `npm run build && git diff --exit-code` in `.github/workflows/ci.yml`. The typings data: `npm run sync-typings -- --check` in the same workflow. The module list only in part: `npm run sync-modules -- --check` there fails for a module missing from `src/lib/modules.ts`, not for one its sources no longer have or an entry edited by hand, so check those in the diff.
- Actions pinned to a SHA with a semver comment, and the SuiteCloud license variable set only where ADR 0008 allows: `test/actions.test.ts`.
- Pull request title in Conventional Commits form: `.github/workflows/pr-title.yml`.
- Breaking notes a squash merge would drop from the changelog: `.github/workflows/breaking-notes.yml`.
- Formatting, lint and types: `biome ci --error-on-warnings` in `.github/workflows/code-quality.yml`, and `tsc` through `npm run typecheck`.
