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
npm run build          # compiles src/ to dist/, copies GritQL rules, bundles each preset's rules, writes biome-manifest.json and the preset configs
npm run typecheck      # type-checks src, scripts and tests
npm run check          # biome check
npm run format         # applies Biome's fixes, after a type-check
npm run new-rule       # starts a rule (see "Changing or adding a rule")
npm run docs           # writes the rule pages, their index and the ESLint migration table (after npm run build)
npm run sync-modules   # refreshes the N/ module list from @hitc/netsuite-types
npm run sync-typings   # refreshes the type-definition data from @hitc/netsuite-types
npm test               # builds first, then tests the built package
npm run breaking-notes # checks that a pull request's squash merge keeps its breaking notes (docs/maintaining.md)
npm run compare        # shows what a change makes the rules report (see "Evidence")
```

## Changing or adding a rule

Read [docs/rule-priority.md](docs/rule-priority.md) first. It says which sources a rule may come from, which wins when they disagree, and what name, severity and preset the rule gets. Assume SuiteScript 2.1 only. Do not add a generic JavaScript rule unless it has a SuiteScript-specific justification and Biome does not already cover it. A rule reads script sources, never build output ([ADR 0017](docs/adr/0017-lint-script-sources-never-build-output.md)): do not change a rule only so that it works on compiled code.

Before writing a rule, know where its building blocks are. The JS plugin API types are in `node_modules/@biomejs/runtime/` (`plugin.d.ts`, `js_ast.d.ts`, `semantic.d.ts`). Shared helpers live in `src/lib/`, so reuse one before writing your own (`test/rule-helper-duplicates.test.ts` fails when a rule redeclares a `src/lib` export or another rule's top-level name, or two `src/lib` modules declare the same name):

- `amd-name.ts`: the module id a `define('id', ...)` call names, and whether it makes the file unrunnable (a split pair's shared module).
- `api-version-tag.ts`: what is wrong with a file's `@NApiVersion` tag (empty, invalid, missing or repeated), and which is unrunnable (a split pair's shared module).
- `ast.ts`: the file root, every node below one, a function's name, the name a value is stored under (`storedName`, `assignedProperty`), and an expression on one line (`oneLine`), a call's callee as text to match, however the call is split over lines (`calleeText`), a callee without `.promise`, the name a call calls, which rules most calls out quicker than `calleeText` (`calledMember`, `calledFunction`, `calledObject`, `calledName`), whether a name is read as a value, and whether a node is a function (`isFunction`) or one of any kind, class members and accessors included (`isAnyFunction`).
- `bindings.ts`: follow an identifier to its declaration, initializer or constant value, and whether the operator around a value only tests it (`isTestedBy`).
- `biome-modules.ts`: read AMD `define()` and ES `import`/`export` in the Biome AST, including whether a file is an ES module source (`hasModuleSyntax`), which imports a build keeps as `define` dependencies (`moduleSource`, `isCompiledDependency`) and the names an ES module exports at run time (`esRuntimeExports`, or `readableExportNames` when `export *` may hide some).
- `classify.ts`: what a file is, asked once through `classify(node)`: script or library, its declared and inferred script types, its side, whether it is an ES module that imports or re-exports `N/`, whether it is an ES module NetSuite reads through the `define` its build makes (`esScript`), whether a node is its first `define`, the function that `define` is given by name (`namedFactory`), inside a SuiteScript module or SuiteScript code at all (`isSuiteScript`), and the names the module around a node returns (or the file's module, wherever a node is: `fileReturnedNames`). Use it rather than reading `@NScriptType` or returned names yourself.
- `completion.ts`: how a function's body can end (its end, a `return` with or without a value), read from its control flow.
- `define.ts`: whether a call is NetSuite's `define` (`isDefineCall`), which it never is in a file that declares or imports one of its own (`hasOwnDefine`), every such call in a file (`defineCalls`), and parse a `define([...], fn)` or `require([...], fn)` call into its dependencies and function, or a `define([...], factory)` whose factory is a function given by its name (`parseNamedDefine`).
- `entry-point-findings.ts`: the entry points a module returns checked against its declared or inferred script type, and whether a first `define` returning, or an ES module exporting, none of its declared type's entry points makes the file unrunnable (a split pair's shared module).
- `entry-point-lookup.ts`: which entry points a function is, whatever its own name (`entryPointsOf`, `isEntryPoint`), and whether the script itself may give one a second argument (`mayGetSecondArgument`).
- `entry-points.ts`: the names a module returns from its `define()`.
- `extra-defines.ts`: the `define()` calls after a file's first, and whether one nested in a server script's factory makes the file unrunnable (a split pair's shared module).
- `file.ts`: the `defineRule` every rule uses, and `perFile`, which works an answer about the whole file out once instead of for every node a rule visits. `perNode` remembers the answer for the last node asked about, which the rules of a bundle share. Biome's plugin runtime is slow, so a rule must not read the whole file for each node (`test/file-memory.test.ts` counts it).
- `global-checks.ts`: whether code runs only after a check that a global exists (`typeof X`, `X && ...`, an early return, a UMD wrapper).
- `headers.ts`: recognise a header-setting call on a request or response, and read the headers of an `N/https` request (`requestHeaders`).
- `inference.ts`: infer a script type from returned entry-point names, and report mismatches.
- `loaded-record.ts`: what a script calls on a record it loaded.
- `log.ts`: recognise `log.*` calls and read their arguments.
- `modern-syntax.ts`: recognise ECMAScript 2015+ syntax, and whether NetSuite was seen refusing it under 2.0 (a split pair's shared module).
- `module-calls.ts`: resolve `module.method(...)` and `module.Enum.X` to an `N/` module and its typings (`moduleOfReceiver`: not a `define` parameter that may hold another value by then, which only `boundModule` still names).
- `module-functions.ts`: a file's functions, without those in a later `define` that is a copy of the first, and whether a function is the factory of the `define` NetSuite runs (`isFactory`).
- `module-globals.ts`: which module a member read from an unbound `crypto`, `log` or `util` is meant to come from (never the browser's own `crypto` members).
- `module-scope.ts`: find API calls made at module scope, whether they are governed, whether a `define`'s module scope is checked (a script with `@NScriptType`, or a library), and the uses NetSuite refuses while a `define` callback runs; an ES module's top level counts as that callback (a split pair's shared module).
- `module-script-types.ts`: which script sides each `N/` module works on.
- `modules.ts`: valid module names and identifiers (generated; `npm run sync-modules`).
- `options.ts`: read a call's arguments and options object, unquote keys, ask whether an object has a key (`hasProperty`), and the node kinds a literal argument can have.
- `parameter-read.ts`: what an expression reads from a function's first parameter, through destructuring and variables (`pathRead`, `readsFromParameter`).
- `parameters.ts`: a function's parameters by position (`parametersOf`), whether a declared name is one, not destructured from one (`isParameter`), its first one, and the function whose first parameter a binding is.
- `record-mode.ts`: the standard or dynamic mode of a record a call returns.
- `require-calls.ts`: whether a call calls RequireJS's `require` (the global, or the one `define` provides under any name) rather than a project's own function, and the module it binds a name to.
- `require-instead-of-define.ts`: top-level `require(...)` calls a script makes in place of `define` (a split pair's shared module).
- `required-options.ts`: the options an object literal defines, and spreads.
- `script-type-tag.ts`: what is wrong with a file's `@NScriptType` tag (a bad value, missing or repeated), and which is unrunnable (a split pair's shared module).
- `script-types.ts`: script types, valid `@NScriptType` values and their entry points.
- `server-promise-members.ts`: which module functions carry `.promise` on the server.
- `split.ts`: `SplitFinding`, the finding with an `unrunnable` verdict that each split pair's shared module returns ([docs/rule-priority.md](docs/rule-priority.md#splitting-a-rule)).
- `strings.ts`: what makes a string at run time (literals, templates, `+`).
- `suiteql.ts`: recognise `runSuiteQL` calls and read their query.
- `suitescript-21-only.ts`: the `define` dependencies, imports and re-exports a 2.0 or 2.x file lists that exist only in SuiteScript 2.1 (a split pair's shared module).
- `suitescript.ts`: static strings, SuiteScript 1.0 names and the equality operators.
- `tags.ts`: read `@NApiVersion`, `@NScriptType` and other JSDoc tags from a file (`fileComments`; `commentsIn` reads those below one node), its top-level items (`rootItems`), and the line of the first node that matches (`firstLine`); escape text for a regular expression (`escapeRegExp`).
- `traced-object.ts`: what an expression holds, traced to its `N/` module: the module, an object its functions return (`query.create()`), or one an entry point's context holds (`context.form`). Ask it before a rule matches a method by its name. `isOwnObject` says when an object is surely the project's own, for a rule that checks SuiteScript code only, on an object that scripts pass to helpers.
- `transaction-types.ts`: which record types are transactions.
- `typescript-source.ts`: whether the linted file is a TypeScript source.
- `typings.ts`, `typings-data.ts`: the shape of the type-definition data, and the data itself (generated; `npm run sync-typings`).
- `unknown-modules.ts`: the `N/` modules a `define`, `require`, `import` or `export ... from` names that NetSuite cannot load (type-only or unknown), and which are unrunnable (a split pair's shared module).
- `untagged-suitescript1.ts`: whether a file is an untagged SuiteScript 1.0 script, which `noUntaggedSuiteScript1` reports once and `noSuiteScript1Api` leaves alone.
- `walk.ts`: runs the rules of a config's bundle in one walk of the file, and reports for each what it found. `scripts/bundle.ts` puts it in the bundles: a rule never imports it.

Do not walk an expression with a function that calls itself for each level, unless something bounds the depth: Biome's plugin runtime refuses a few hundred nested calls, and a long `a + b + c` or `.then()` chain has more levels than that. Use `descendants`, or a loop with a list of the nodes left (`test/long-expressions.test.ts`).

Start a new rule with the scaffold, giving it the tier of its source (1 Oracle agent skill, 2 type definitions, 3 Oracle documentation, 4 SuiteScript-specific, which may be opinionated, 5 generic JavaScript):

```sh
npm run new-rule -- noFooBar --tier 3          # a TypeScript rule
npm run new-rule -- noFooBar --tier 3 --grit   # a GritQL rule
```

In PowerShell, quote the separator (`npm run new-rule '--' noFooBar --tier 3`), because PowerShell otherwise swallows the bare `--`. The scaffold creates the rule file in `src/rules/`, a fixture in `test/fixtures/` and the rule's data file in `scripts/rules/` (its description, sources, preset and test cases), edits no other file, and prints what is left. Each placeholder is marked `TODO(new-rule)`, and `npm test` fails until none is left, because the tier, severity and preset are decisions for you:

1. Write the rule. In its comment, quote the source and say which file or page it came from (or, for a Tier 4 opinion with no outside source, state the opinion and the reason), and give the reason for the severity. The tier is already in the data file, `scripts/rules/<name>.ts`, from `--tier`: confirm it there. The comment need not repeat it.
2. Make the fixture report the rule, and set the expected count in `scripts/rules/<name>.ts`. CodeQL scans the fixtures too, so in a deliberately bad example avoid a value it recognises, such as a host name in `includes()`, when the rule doesn't need it.
3. Fill in the description and sources in `scripts/rules/<name>.ts` (a description has 150 characters at most, and the rest goes in `details`, which only the rule's page shows), and set `preset` to the smallest preset the rule is in ([docs/rule-priority.md](docs/rule-priority.md), "Severity and presets"), or keep `optIn` with the reason it is in no preset. A `prefer...` rule also needs a section in [ADR 0019](docs/adr/0019-preference-rules-say-why-they-exist.md#preference-rules).
4. Verify each claim about what the platform does, as [docs/verification/README.md](docs/verification/README.md) describes. In the rule's comment, cite the results page for each claim or mark it "unverified", and cite the contradiction id when sources disagree. List the results page in `verifications` in the data file too, which puts it on the rule's page.
5. Run `npm run build` and `npm run docs`, and commit the results.

While you work, build and run a subset of the tests with `npm run build && node --test --test-name-pattern=<text> test/rules-extra.test.ts`. Tests that lint, and `npm run docs`, run the built rules, so they stop when `dist/` is missing, unfinished or older than what the build reads (`src/`, the rules' data files in `scripts/rules/`, the build's own scripts and the `tsconfig` files). Other tests do not check it. `npm run build`, `npm test` and `npm run compare` each rewrite `dist/`, so run one at a time in a worktree. The pattern matches test titles. The case-table tests in `rules-extra.test.ts` start with the rule name, so `<text>` can be the rule. The tests in `test/rules.test.ts` have descriptive titles, so pick a word from the title. The full `npm test` takes a few minutes, so run it once at the end. It runs every test file in one process, so the files share one limit on how many Biome processes run at once, and a test must undo any global state it changes.

Generated files (`biome-manifest.json`, the preset configs `configs/minimal.json`, `configs/recommended.json` and `configs/strict.json`, `src/lib/modules.ts`, `src/lib/typings-data.ts`, `docs/rules/`, the table in `docs/migrating-from-eslint.md`) come from scripts. Change the source and regenerate; do not edit them by hand. `configs/suitescript2.json` is written by hand. [GLOSSARY.md](GLOSSARY.md) defines the terms used across the code, and [docs/adr/](docs/adr/) records the decisions that override a source.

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

## Before a release

These are recommendations, not requirements. Before a minor or major release, and before a patch that changes what a rule reports, run the release's built plugin (from `npm pack`) on a real SDF project:

- Use a fresh checkout of the project's script sources, never its build output ([ADR 0017](docs/adr/0017-lint-script-sources-never-build-output.md)), in a scratch copy with blanket suppressions (file-level `biome-ignore-all` lines) removed.
- **`configs/minimal`:** 0 findings on working code that is deployed today ([ADR 0016](docs/adr/0016-minimal-reports-only-verified-unrunnable-files.md)). Prove the rules ran with a mutation check: break a copy of a file in a way a `minimal` rule reports, and see it reported.
- **`configs/recommended`:** every error is a real break.
- **`configs/strict` plus the opt-in rules:** compare the count of each rule with the last release's run, and explain every change by the [CHANGELOG](CHANGELOG.md).

Every false positive gets a fix and a fixture before the release. A finding whose truth is unclear gets a probe ([docs/verification/README.md](docs/verification/README.md)) or a recorded maintainer decision. Public text, such as a pull request or a results page, gives counts by rule only: no file names, code or project names. Optionally, also run the public sample files (Oracle's SDK samples, the type definitions' examples and this plugin's example repository).
