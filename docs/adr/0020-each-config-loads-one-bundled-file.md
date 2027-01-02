# Each config loads one bundled file, which walks each file once

Biome loads every plugin file in a JavaScript realm of its own, once for each thread and once more to check it, and reads the modules it imports again each time. With a file for each rule, `configs/recommended` spent about 3 seconds on a tiny file, nearly all of it on loading. So the build bundles each preset's rules into `dist/bundles/<preset>.js`, and `configs/<preset>` points there. The file exports each rule under the name Biome gives the rule's own file (`biome-plugin-suitescript/<rule>`), so findings and ignore comments do not change (maintainer decision, 2026-12-24).

The rules' own files, the rule entries and the presets in `biome-manifest.json` stay, so a consumer can still add a rule by name, with its own `includes`, or list a preset.

## One walk for all the rules

**Being replaced by [ADR 0021](0021-rules-read-shared-facts-about-the-file.md):** a rule that has moved to shared facts takes no part in this walk, and the walk goes when the last rule has moved. One bundle per config stays, and then this section goes.

Biome also walks the linted file again for every export of a plugin. So a bundle has one more export, `biome-plugin-suitescript`, which walks the file once, runs every rule on it, keeps what each finds and reports nothing. Each rule's own export then reports what was kept for it (`src/lib/walk.ts`, maintainer decision, 2026-12-24).

This is fast because of what Biome 2.6.10 to 2.6.12 were seen to do: call a plugin's exports in the order of their names, all of them for one root (a file, or one script of a `.vue` file) before the next root. Biome does not promise that, so the findings do not rely on it alone. A rule's export uses what was kept only when Biome's semantic model for the root it is given accepts the root last walked, and only once, because Biome refuses to take the same code fix again. Otherwise it walks that root itself, for its rule alone, about as slow as before. So a finding is not lost, repeated or put on another root when the order changes, or when an export is never called.

That the model refuses a node of another root is what Biome does, not what it documents (`model_node` in `crates/biome_js_runtime/src/semantic.rs`, the same in 2.6.10 to 2.6.12). A wrong finding would need Biome to change its order and to stop refusing such nodes. `test/shared-walk.test.ts` calls the exports in other orders and fails if the model stops refusing, also on the latest Biome in CI.

When a rule throws, the others go on, and its export throws the error after its findings. When a rule nests more than about 512 calls, Biome ends the whole call and nothing can catch that. The shared walk is then lost, and every rule walks that file itself.

## Considered Options

- **esbuild, rollup and rolldown** give bundles with the same findings and lint speed. rolldown was chosen: its `recommended` bundle is smaller than rollup's (396 KB against 619 KB), it does not warn about the import cycle in `src/lib/`, and it has no install script, which esbuild has. It is a dev dependency: consumers never install it.
- **Rules that declare the names they read**, so that the walk skips a rule on any other call. It was faster still in a prototype. Not done, because a name left out loses findings without a sign: for 27 of the 72 rules that would declare names, no fixture covers at least one of them.
- **Trust Biome's order, or detect when it changes.** Asking the model needs no assumption about the order, and costs next to nothing.
- **Compare the full text of the roots.** It needs nothing from Biome, but every rule's export reads the text of every root, so a `.vue` file with many template expressions took longer than without the shared walk.
- **Point the presets at the bundles too.** A preset in the manifest is a list of rule names, so it cannot.

## Consequences

- `biome inspect plugins` and `--profile-rules` show one plugin for a config, not each rule.
- Biome drops a preset listed twice, but does not know that a bundle holds the same rules. A config that extends `configs/recommended` and also lists `presets/recommended`, beside it or in `overrides`, reports each finding twice. Overlaps such as a config and one of its rules by name did so before too.
- A rule that throws on several nodes of a file is reported once for the file, not once for each node. A rule that nests too deep stops there for that file, where before it went on with the next node, and Biome also reports `Rule biome-plugin-suitescript errored` for the shared walk. No rule is known to do that: `test/long-expressions.test.ts` runs them all on long expressions, 100 nested expressions and 600 nested statements. Two did until #386: `requireClientValidateReturn`, on 168 or more nested `if` blocks in a validator, and `noRestletStringReturn`, on hundreds of parentheses around what a RESTlet returns.
- A bundle runs only on the kinds of root that `src/facts/rule.ts` lists, where a rule loaded from its own file, unless it is over facts, also runs in a kind it does not list. Biome 2.6.12 added one. `test/shared-walk.test.ts` compares the list with the installed Biome, so the CI job with the latest Biome fails when there is a new one.
- A rule in `src/` that is not over facts reports with Biome's `registerDiagnostic` as before. The build gives it the one of `src/lib/walk.ts` in a bundle.
- The package is larger: the bundles repeat code that `dist/rules/` and `dist/lib/` hold. They are not minified.
- A GritQL rule cannot be in a JavaScript bundle, so the build lists it in the config by name.
