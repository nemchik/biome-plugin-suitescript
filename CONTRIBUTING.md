# Contributing

Thanks for helping. Bug reports, rule proposals, fixes and docs are all welcome. By taking part you agree to the [Code of Conduct](CODE_OF_CONDUCT.md). For a security problem, follow [SECURITY.md](SECURITY.md) instead of opening an issue.

Good places to start are issues labelled [`good first issue`](https://github.com/nemchik/biome-plugin-suitescript/labels/good%20first%20issue) and [`help wanted`](https://github.com/nemchik/biome-plugin-suitescript/labels/help%20wanted). Say on the issue that you are picking one up.

## Set up

You need the Node.js and npm versions in `package.json` `devEngines` (also in `.nvmrc` and `.tool-versions`).

`package.json` `engines.node` follows Oracle's [SuiteCloud CLI for Node.js Installation Prerequisites](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1558708810.html): "SuiteCloud CLI for Node.js requires Node.js version 24 LTS." Change it only when that page changes, and keep `devEngines`, `.nvmrc` and `.tool-versions` inside the range.

```sh
npm install
npm run skills:install   # restores the agent skills and links them for Claude Code; optional unless you use agents
npm run build
npm test
```

Git hooks (lefthook) run Biome on staged files before each commit and reinstall dependencies after a checkout or merge.

## Development

The source is TypeScript in `src/`, compiled by `tsc` to `dist/`, the only code that is published. The build then bundles each preset's rules with rolldown into `dist/bundles/`, one file for each config ([ADR 0020](docs/adr/0020-each-config-loads-one-bundled-file.md), `scripts/bundle.ts`). A rule listed by name still loads its own file in `dist/rules/`, so a rule must work both ways: in a bundle, the rules run in one walk of the file and share the state a `src/lib/` module keeps, and a rule loaded from its own file has its own copy. Scripts and tests are TypeScript too and run directly on Node.

```sh
npm run build          # type-checks, compiles src/ to dist/, bundles each preset's rules, writes biome-manifest.json and the preset configs
npm run typecheck      # type-checks src, scripts and tests
npm run check          # biome check
npm run format         # applies Biome's fixes, after a type-check
npm run new-rule       # starts a rule (see "Changing or adding a rule")
npm run docs           # writes the rule pages, their index, the ESLint migration table and the evidence index (after npm run build)
npm run sync-modules   # refreshes the N/ module list from @hitc/netsuite-types
npm run sync-typings   # refreshes the type-definition data from @hitc/netsuite-types
npm test               # builds first, then tests the built package
npm run breaking-notes # checks that a pull request's squash merge keeps its breaking notes (docs/maintaining.md)
npm run compare        # shows what a change makes the rules report (see "Evidence")
npm run differences    # fails when a difference from 2.2.0 has no reason (see "Differences from 2.2.0")
npm run speed          # times the working tree against 2.2.0 (see "Speed")
```

## Changing or adding a rule

Read [docs/rule-priority.md](docs/rule-priority.md) first. It says which sources a rule may come from, which wins when they disagree, and what name, severity and preset the rule gets. Assume SuiteScript 2.1 only. Do not add a generic JavaScript rule unless it has a SuiteScript-specific justification and Biome does not already cover it. A rule reads script sources, never build output ([ADR 0017](docs/adr/0017-lint-script-sources-never-build-output.md)): do not change a rule only so that it works on compiled code.

Before writing a rule, know where its building blocks are. The JS plugin API types are in `node_modules/@biomejs/runtime/` (`plugin.d.ts`, `js_ast.d.ts`, `semantic.d.ts`). Shared helpers live in `src/lib/`: [src/lib/README.md](src/lib/README.md) lists them by the question they answer, so reuse one before writing your own.

Do not walk an expression with a function that calls itself for each level, unless something bounds the depth: Biome's plugin runtime refuses a few hundred nested calls, and a long `a + b + c` or `.then()` chain has more levels than that. Use `descendants`, or a loop with a list of the nodes left (`test/long-expressions.test.ts`).

Start a new rule with the scaffold, giving it the tier of its source (1 Oracle agent skill, 2 type definitions, 3 Oracle documentation, 4 SuiteScript-specific, which may be opinionated, 5 generic JavaScript):

```sh
npm run new-rule -- noFooBar --tier 3
```

In PowerShell, quote the separator (`npm run new-rule '--' noFooBar --tier 3`), because PowerShell otherwise swallows the bare `--`. The scaffold creates the rule file in `src/rules/`, a fixture in `test/fixtures/` and the rule's data file in `scripts/rules/` (its description, sources, preset and test cases), edits no other file, and prints what is left. Each placeholder is marked `TODO(new-rule)`, and `npm test` fails until none is left, because the tier, severity and preset are decisions for you:

1. Write the rule. In its comment, quote the source and say which file or page it came from (or, for a Tier 4 opinion with no outside source, state the opinion and the reason), and give the reason for the severity. The tier is already in the data file, `scripts/rules/<name>.ts`, from `--tier`: confirm it there. The comment need not repeat it.
2. Make the fixture report the rule, and set the expected count in `scripts/rules/<name>.ts`. CodeQL scans the fixtures too, so in a deliberately bad example avoid a value it recognises, such as a host name in `includes()`, when the rule doesn't need it.
3. Fill in the description and sources in `scripts/rules/<name>.ts` (a description has 150 characters at most, and the rest goes in `details`, which only the rule's page shows), and set `preset` to the smallest preset the rule is in ([docs/rule-priority.md](docs/rule-priority.md), "Severity and presets"), or keep `optIn` with the reason it is in no preset. A `prefer...` rule also needs a section in [ADR 0019](docs/adr/0019-preference-rules-say-why-they-exist.md#preference-rules).
4. Verify each claim about what the platform does, as [docs/verification/README.md](docs/verification/README.md) describes. In the rule's comment, cite the results page for each claim or mark it "unverified", and cite the contradiction id when sources disagree. List the results page in `verifications` in the data file too, which puts it on the rule's page.
5. Run `npm run build` and `npm run docs`, and commit the results.

The scaffold makes a rule in two files, as most rules still are. A rule can also be in one file, and each moves to that form when it moves to the engine of 3.0, where a rule reads shared facts about the file ([#451](https://github.com/nemchik/biome-plugin-suitescript/issues/451)), so read `scripts/rules/<name>.ts` above as the end of `src/rules/<name>.ts` for a rule that has moved. `src/rules/noWildcardCors.ts` is an example. To move a rule:

1. Move the `export default { ... } satisfies RuleData` of `scripts/rules/<name>.ts` to the end of `src/rules/<name>.ts`, with the import it needs, now from `../../scripts/sources.ts`. Delete `scripts/rules/<name>.ts`: a rule with its data in both files, or in neither, fails the build.
2. Keep the data and the check apart: neither may use a name that the other declares or imports, and the build fails when one does. The build cuts the data and its import from the compiled rule, so that they are not published (`scripts/rule-file.ts`). Put a comment about the data inside the `export default` or above it: one after it stays in the published file.
3. Run `npm run build` and `npm run docs`. Neither changes a committed file.

While you work, build and run a subset of the tests with `npm run build && node --test --test-name-pattern=<text> test/rules-extra.test.ts`. Tests that lint, and `npm run docs`, run the built rules, so they stop when `dist/` is missing, unfinished or older than what the build reads (`src/`, the data files in `scripts/rules/`, the build's own scripts and the `tsconfig` files). Other tests do not check it. `npm run build`, `npm test`, `npm run compare`, `npm run differences` and `npm run speed` each rewrite `dist/`, so run one at a time in a worktree. The pattern matches test titles. The case-table tests in `rules-extra.test.ts` start with the rule name, so `<text>` can be the rule. The tests in `test/rules.test.ts` have descriptive titles, so pick a word from the title. The full `npm test` takes a few minutes, so run it once at the end. It runs every test file in one process, so the files share one limit on how many Biome processes run at once, and a test must undo any global state it changes.

Generated files (`biome-manifest.json`, the preset configs `configs/minimal.json`, `configs/recommended.json` and `configs/strict.json`, `src/lib/modules.ts`, `src/lib/typings-data.ts`, `src/lib/enum-data.ts`, `docs/rules/`, `docs/verification/results/README.md`, the table in `docs/migrating-from-eslint.md`) come from scripts. Change the source and regenerate; do not edit them by hand. `configs/suitescript2.json` is written by hand. [GLOSSARY.md](GLOSSARY.md) defines the terms used across the code, and [docs/adr/](docs/adr/) records the decisions that override a source.

## Pull requests

- Use [Conventional Commits](https://www.conventionalcommits.org) (`feat:`, `fix:`, `docs:`, `ci:`...); release-please builds the changelog and versions from them. Versions follow the policy in [ADR 0012](docs/adr/0012-1-0-means-a-stable-surface-adoptable-by-a-legacy-project.md), so pick the type that matches it (removing or renaming a rule, config or preset is breaking). The pull request title must follow them too, and the `PR title` check enforces it ([#48](https://github.com/nemchik/biome-plugin-suitescript/issues/48)). The squash commit always takes the pull request title, so the title decides the type and the `!`, also when the branch has one commit. A branch with several breaking commits may also need an override block in the pull request's text, which the `Breaking notes` check tells you ([docs/maintaining.md](docs/maintaining.md#breaking-notes)).
- Run `npm run format` and `npm test` before pushing. CI runs `biome ci --error-on-warnings`, `tsc` and the tests against the oldest supported, the locked and the latest Biome.
- Keep a pull request to one concern, and link the issue it closes.
- Map every acceptance criterion to its evidence, as the next section describes.

## Evidence

A pull request maps every acceptance criterion of every issue it closes to evidence, or lists it as a deviation. Put the map in the pull request template's "Evidence and deviations" section.

- Evidence is a test (its file and name), the output of a run (the command and the line that shows the result), or a diff line (`file:line`). A docs-only change can cite the diff line that meets the criterion.
- A deviation names the criterion, says what was done instead or left out, and says why.
- A change under `src/lib/` can change any rule. Run `npm run compare` and list every difference it prints, each as a behaviour change or a fixed bug. No differences is evidence too: quote that line.
- Every row of a behaviour table (what a rule reports before and after) matches the output of `npm run compare`, whichever files the pull request changes.

```sh
npm run compare                                       # against origin/main
npm run compare -- biome-plugin-suitescript-v1.1.1    # against any commit, tag or branch
npm run compare -- origin/main oldName=newName        # a renamed rule, compared with its old name; add a pair for each
```

The same lines work in PowerShell: it swallows the `--`, but the command has no flags, so npm passes the rest on without it. The command builds the base in a temporary worktree and the working tree in place, lints every fixture in `test/fixtures/` with each rule alone and with each preset's config, and prints the differences as a table for the pull request. That takes about two minutes. It exits non-zero only when it could not compare or could not remove the worktree. Run `git fetch` first, and nothing else that builds or reads this checkout's `dist/` at the same time.

- Both builds use the working tree's fixtures and installed packages, so an edited fixture or an updated Biome is not a difference. A fixture that only the base has is not linted.
- A rule that only one side has is named above the table, and everything it reports is a difference. A renamed rule without its pair shows as one rule deleted and one added.
- Messages are compared as they are, so a message that names a renamed rule is a difference.

It sees only the file shapes the fixtures have. When a review finds a shape that none of them has, add it as a `matrix-*` fixture.

A reviewer, human or `/code-review`, treats a criterion with neither evidence nor a deviation as a finding.

Maintainers: see [docs/maintaining.md](docs/maintaining.md) for the scheduled workflows. Agents: see [AGENTS.md](AGENTS.md).

## Differences from 2.2.0

While 3.0 is built ([#451](https://github.com/nemchik/biome-plugin-suitescript/issues/451)), every difference from 2.2.0 needs a reason. `npm run differences` builds the working tree, lints every fixture and every probe with it and with the published 2.2.0 (which `npm ci` installs as `biome-plugin-suitescript-2.2.0`), with each rule alone and with each preset's config, and compares the rule, line, severity and message. It fails for a difference that the list lacks, and for an entry that matches no difference any more. CI runs it on every pull request. It takes a few minutes and rewrites `dist/`.

The list is the folder `scripts/differences/`, with one file for each ticket, so that pull requests do not conflict. Name yours `<issue>-<what>.ts`:

```ts
import type { Entry } from "../differences.ts";

export default [
    {
        gained: { "log-aliases.js": [12, 15] },
        reason: "#440: the module is found under any name",
        rule: "requireLogTitle",
    },
] satisfies Entry[];
```

An entry has a `rule`, a `reason` and what changed. The reason names a results page (`docs/verification/results/<page>.md`) or an issue; for a decision in the spec, that is `#451`. What changed is one or more of these:

| Key                                                  | Covers                                                                                                                                               |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `added: true`, `removed: true`                       | a rule that is new or gone, and all it reports. A new rule also lists its presets in `joined`                                                        |
| `renamedFrom: "oldName"`                             | the new name only. The rule is compared with its old name, and other entries may keep the old name                                                   |
| `joined: ["strict"]`, `left: ["recommended"]`        | each preset a rule joined or left. A rule moved from `recommended` to `strict` only left `recommended`, since `strict` had it too                    |
| `gained: { "file.js": [3] }`, `lost: { ... }`        | reports that are new or gone, by file and line, with a line twice for two reports at two columns or with two messages. A probe is `probes/<name>.js` |
| `severity: { before: "error", after: "warning" }`    | that change wherever the rule reports. Add `at: { "file.js": [3] }` to cover only some lines                                                         |
| `message: { before: "old part", after: "new part" }` | messages in which only this part changed, everywhere or `at` some lines                                                                              |

The command prints each difference with the rule, the key, the file and the line, such as `not listed: requireLogTitle gained log-aliases.js:12`. A difference that only a config shows, and that no rule joining or leaving its preset explains, has the config as its rule (`configs/strict`).

A file that 2.2.0 fails on stops the command, and Biome's error names the rule but not the file. A file that 2.2.0 hangs on makes the command wait, in CI until the job's time limit. So a pull request that adds such a fixture also adds an entry that leaves it out, in its own file of the list, with the issue and what 2.2.0 does:

```ts
{ notLinted: "noFooBar-loop.js", reason: "#443: 2.2.0 hangs on it" },
```

This command then lints that file with neither version, and prints how many files are left out and their names. The fixture's own tests still lint it. An entry for a file that does not exist fails.

## Speed

3.0 has a speed target ([#451](https://github.com/nemchik/biome-plugin-suitescript/issues/451)): `recommended` takes at most 60% of the time of 2.2.0 on the fixtures (a ratio of 0.60), and is not slower on files of 8,000 or more lines. `npm run speed` builds the working tree and times both versions in the same run.

```sh
npm run speed                                    # configs/recommended
npm run speed -- strict                          # another preset
npm run speed -- requireOptions noUnknownOptions # only these rules
npm run speed -- recommended rounds=10           # more rounds than the usual 4
```

Run it when a pull request moves rules to the new engine, with those rules, when it changes something that every rule uses, and before the 3.0 release. Put its output in the pull request. It is not part of CI, because CI machines are too uneven. A run takes about three minutes, longer on a busy computer, and rewrites `dist/`. Close other programs first, plug a laptop in, and leave the computer alone until it ends.

- **What is timed:** a whole `biome lint` run, since that is what a user waits for, on the fixtures and on generated scripts of more than 8,000 lines. Files that the list in `scripts/differences/` leaves out are not linted.
- **The ratio** is the working tree's time divided by that of 2.2.0 in the same round. The versions take turns, in the other order each round. The command prints two ratios, each with its median and range, and the one to read is in bold. For a preset, that is the ratio of the whole time, which the target for `recommended` is on. For a list of rules, it is the ratio without Biome's own time (what a run takes with no plugin, timed in each round too): that time is the same for both versions, and it is a large part of a short list's run, so it pulls the ratio towards 1.
- **Words in place of the ratio without Biome's own time:** `too small to measure` means that 2.2.0 added less than 10% to Biome's own time (the median of the rounds), so time more rules together. `the working tree adds less than 10% to Biome's own time` means that 2.2.0 added more and the working tree hardly anything: a very good result, which you can use as it is.
- **A list of rules** is bundled from each version first, since rules share their work only in a bundle. A renamed rule goes by its new name, and is found in 2.2.0 by the `renamedFrom` of its entry. With a preset, both times also include the native rules that its config sets, and the command says so when those are not the same in both versions.
- **`DO NOT TRUST`** in the last line comes with the reason: other programs used more than 20% of the processors during the runs on the fixtures or on the large files (measured just before each lint), the ratio in bold is too small to measure or has a round more than 10% from its median (from 8 rounds on, one in eight on each side may be), there were fewer than 4 rounds, or neither version found anything in any file. Such a run is no evidence, whatever its ratio.
- **The counts of findings** are printed for both versions. When they differ, explain it in the pull request: a rule that reports less may be faster only for that.
- It stops when Biome or a rule fails, or when the working tree reports nothing where 2.2.0 reports something, or a version not the same in every round, so that a broken version does not look fast.

## Before a release

These are recommendations, not requirements. Before a minor or major release, and before a patch that changes what a rule reports, run the release's built plugin (from `npm pack`) on a real SDF project:

- Use a fresh checkout of the project's script sources, never its build output ([ADR 0017](docs/adr/0017-lint-script-sources-never-build-output.md)), in a scratch copy with blanket suppressions (file-level `biome-ignore-all` lines) removed.
- **`configs/minimal`:** 0 findings on working code that is deployed today ([ADR 0016](docs/adr/0016-minimal-reports-only-verified-unrunnable-files.md)). Prove the rules ran with a mutation check: break a copy of a file in a way a `minimal` rule reports, and see it reported.
- **`configs/recommended`:** every error is a real break.
- **`configs/strict` plus the opt-in rules:** compare the count of each rule with the last release's run, and explain every change by the [CHANGELOG](CHANGELOG.md).

Every false positive gets a fix and a fixture before the release. A finding whose truth is unclear gets a probe ([docs/verification/README.md](docs/verification/README.md)) or a recorded maintainer decision. Public text, such as a pull request or a results page, gives counts by rule only: no file names, code or project names. Optionally, also run the public sample files (Oracle's SDK samples, the type definitions' examples and this plugin's example repository).
