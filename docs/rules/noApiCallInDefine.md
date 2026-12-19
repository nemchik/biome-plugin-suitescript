<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data file in scripts/rules/ (description, sources, preset,
  cases) or its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noApiCallInDefine`

A server script with `@NScriptType` makes no call NetSuite refuses while its `define` callback runs (a governed call, `search.create`, `runtime.getCurrentUser()`, `runtime.envType`, `format.format`, `log`), outside `try` and conditions: NetSuite refuses the script record, or the call throws on every run (verified).

- **Severity:** error
- **Presets:** minimal, recommended, all

## Example

Flagged when this rule alone is enabled:

```js
const created = record.create({ type: 'customer' });
```

Reported as error: record.create() cannot run while the define callback runs, so NetSuite refuses the script record or the script fails as it loads; call it from an entry point. (`noApiCallInDefine.js`, line 13).

## Rule source

- Tier 1: [SAFE guide](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-sdf-safe-guide/SKILL.md)
- Tier 3: [Oracle help: SuiteScript 2.1 API Governance](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_157072844224.html)
- Verified: [unrunnable-entry-scripts](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/unrunnable-entry-scripts.md)
- Verified: [module-scope-record-calls](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/module-scope-record-calls.md)
- Verified: [module-scope-search-call](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/module-scope-search-call.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noApiCallInDefine"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
