<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's entry in scripts/rule-sources.ts (description, sources,
  opt-in reason) or the fixture and cases in test/cases.ts, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `preferEntryPointInit`

Initialize lazily from an entry point instead of calling an ungoverned `N/` API while the `define` callback runs (`runtime.getCurrentScript()`, `search.createColumn()`; they work, but the SAFE guide recommends lazy initialization).

- **Severity:** warn
- **Presets:** all

## Example

Flagged when this rule alone is enabled:

```js
const script = runtime.getCurrentScript();
```

Reported as warning: runtime.getCurrentScript() runs at module scope; initialize it lazily from an entry point. (`r-module-scope.js`, line 3).

## Rule source

- Tier 1: [SAFE guide](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-sdf-safe-guide/SKILL.md)
- Verified: [module-scope-runtime-calls](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/module-scope-runtime-calls.md)

Enable it with `"plugins": ["biome-plugin-suitescript/preferEntryPointInit"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
