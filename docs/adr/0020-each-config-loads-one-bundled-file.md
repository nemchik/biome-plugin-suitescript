# Each config loads one bundled file

Biome loads every plugin file in a JavaScript realm of its own, once for each thread and once more to check it, and reads the modules it imports again each time. With a file for each rule, `configs/recommended` spent about 3 seconds on a tiny file, nearly all of it on loading. So the build bundles each preset's rules into `dist/bundles/<preset>.js`, and `configs/<preset>` points there. The file exports each rule under the name Biome gives the rule's own file (`biome-plugin-suitescript/<rule>`), so findings and ignore comments do not change (maintainer decision, 2026-12-24).

The rules' own files, the rule entries and the presets in `biome-manifest.json` stay, so a consumer can still add a rule by name, with its own `includes`, or list a preset.

## Considered Options

- **esbuild, rollup and rolldown** give bundles with the same findings and lint speed. rolldown was chosen: its `recommended` bundle is smaller than rollup's (396 KB against 619 KB), it does not warn about the import cycle in `src/lib/`, and it has no install script, which esbuild has. It is a dev dependency: consumers never install it.
- **Point the presets at the bundles too.** A preset in the manifest is a list of rule names, so it cannot.

## Consequences

- `biome inspect plugins` and `--profile-rules` show one plugin for a config, not each rule.
- A load error in one rule stops every rule of the config.
- Biome drops a preset listed twice, but does not know that a bundle holds the same rules. A config that extends `configs/recommended` and also lists `presets/recommended` reports each finding twice. Overlaps such as a config and one of its rules by name did so before too.
- The package is larger: the bundles repeat code that `dist/rules/` and `dist/lib/` hold. They are not minified.
- A GritQL rule cannot be in a JavaScript bundle, so the build lists it in the config by name.
