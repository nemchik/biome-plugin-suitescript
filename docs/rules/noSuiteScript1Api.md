<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noSuiteScript1Api`

No SuiteScript 1.0 methods (`getFieldValue`, `e.getCode()`) or `window.nlapi*`.

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
window.nlapiLoadRecord('x', 1);
```

Reported as error: 'nlapiLoadRecord' is SuiteScript 1.0; use the SuiteScript 2.1 N/ modules. (`r-old-api.js`, line 3).

## Details

This rule does not report bare `nlapi*`/`nlobj*` names or untagged 1.0 files. Also turn on Biome's `noUndeclaredVariables` for the names and `noUntaggedSuiteScript1` for the files.

## Rule source

- Tier 1: [upgrade skill](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-upgrade/SKILL.md)
- Tier 1: [upgrade skill object mapping](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-upgrade/references/object-mapping.json)
- Verified: [suitescript-1-methods](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/suitescript-1-methods.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noSuiteScript1Api"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
