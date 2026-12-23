# Tag checks are rules, and the CLI is retired

Biome 2.6.9 lets JS plugins read comments ([biomejs/biome#13195](https://github.com/biomejs/biome/pull/13195); tested on 2.6.10: every comment in a file is reachable, and `registerDiagnostic` accepts a comment). That is the condition [ADR 0001](0001-infer-script-type-and-check-tags-in-cli.md) set for retiring the tag-check CLI. Its checks are now rules that run in `biome check`, one check per rule ([ADR 0002](0002-options-are-separate-rules.md)): `requireApiVersion`, `noOldApiVersion`, `requireScriptType`, and the declared type in `entryPoints` (now `noInvalidEntryPoints`) and `noWrongScriptTypeModules`. The `check` and `generate` commands, the package `bin`, the `biome-plugin-suitescript.json` config file and its schema are removed before 1.0, so they never enter the stable surface ([ADR 0012](0012-1-0-means-a-stable-surface-adoptable-by-a-legacy-project.md)).

## Consequences

- This supersedes the CLI half of ADR 0001. Inference stays: rules use the declared `@NScriptType`, and infer the script type from the returned entry points only when no valid tag is declared.
- This supersedes [ADR 0003](0003-cli-checks-only-explicitly-listed-script-sources.md). There is no separate file list: a project scopes the plugin to its script sources with Biome's own `includes`, the same way it scopes any other rule. The reasoning still holds (auto-detecting from `deploy.xml` would check the wrong files), so the plugin still guesses nothing.
- Output formats and exit codes come from Biome (`biome ci`, `--reporter`), not from a command of ours.
- The package has no runtime dependencies. The parser the CLI used is a dev dependency, for the typings extraction script; the glob library is dropped.
- Projects that ran `npx biome-plugin-suitescript check` remove that step and its config file: `biome check` with the `recommended` preset reports the same problems, though an `@NApiVersion` of 1.0, 2.0 or 2.x is now a warning rather than a failure ([ADR 0013](0013-rule-severity-means-it-breaks-or-it-should-not-be-done.md)).
