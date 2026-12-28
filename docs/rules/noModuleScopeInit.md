<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noModuleScopeInit`

No ungoverned `N/` API call while `define` runs: initialize lazily from an entry point.

- **Severity:** warn
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
const script = runtime.getCurrentScript(); // works
```

Reported as warning: runtime.getCurrentScript() runs at module scope; initialize it lazily from an entry point. (`noRefusedModuleScopeCalls-library.js`, line 8).

## Details

`runtime.getCurrentScript()` works there, but the SAFE guide recommends lazy initialization. `search.createColumn()` and `error.create()` are fine there and not reported.

An ungoverned call NetSuite refuses at a server script's record creation (`search.create`, `runtime.getCurrentUser()`, `format.format`, `cache.getCache()`) is `noRefusedModuleScopeCalls`' when it always runs in a script with `@NScriptType` or a library. So is a `runtime.getCurrentScript()` whose `getParameter()` that rule reports, chained or through a `const`.

## Rule source

- Tier 1: [SAFE guide](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-sdf-safe-guide/SKILL.md)
- Verified: [module-scope-runtime-calls](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/module-scope-runtime-calls.md)
- Verified: [unrunnable-entry-scripts](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/unrunnable-entry-scripts.md)
- Verified: [module-scope-parameter-and-cache](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/module-scope-parameter-and-cache.md)
- Verified: [module-scope-parameter-and-cache-2-0](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/module-scope-parameter-and-cache-2-0.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noModuleScopeInit"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
