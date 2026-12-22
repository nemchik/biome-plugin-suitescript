<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data file in scripts/rules/ (description, sources, preset,
  cases) or its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noModuleScopeInit`

Initialize lazily from an entry point instead of calling an ungoverned `N/` API while the `define` callback runs (`runtime.getCurrentScript()` works, but the SAFE guide recommends lazy initialization). `search.createColumn()` is fine there. An ungoverned call NetSuite refuses at a server script's record creation (`search.create`, `runtime.getCurrentUser()`, `format.format`) is `noRefusedModuleScopeCalls`' when it always runs in a script with `@NScriptType` or a library.

- **Severity:** warn
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
const script = runtime.getCurrentScript(); // works
```

Reported as warning: runtime.getCurrentScript() runs at module scope; initialize it lazily from an entry point. (`noRefusedModuleScopeCalls-library.js`, line 8).

## Rule source

- Tier 1: [SAFE guide](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-sdf-safe-guide/SKILL.md)
- Verified: [module-scope-runtime-calls](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/module-scope-runtime-calls.md)
- Verified: [unrunnable-entry-scripts](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/unrunnable-entry-scripts.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noModuleScopeInit"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
