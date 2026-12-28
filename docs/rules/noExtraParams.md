<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noExtraParams`

A callback parameter that the module uses but no dependency fills (it is always `undefined`).

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
define(['N/record'], (record, search) => [record, search]);
```

Reported as error: Excess module identifier 'search'. (`define-shapes.js`, line 11).

## Details

It does not report an extra parameter that nothing uses. Biome's [`noUnusedFunctionParameters`](https://biomejs.dev/linter/rules/no-unused-function-parameters/) does, and `configs/recommended` and `configs/strict` turn it on. If you list only this plugin's presets or rules under `plugins`, turn that rule on yourself, or nothing reports them.

## Rule source

- Tier 4: [btonasse `no-extra-modules`](https://github.com/btonasse/eslint-plugin-suitescript/blob/master/lib/rules/no-extra-modules.js)
- Tier 4: [amd `no-extra-params`](https://github.com/acdvs/eslint-plugin-amd/blob/main/lib/rules/no-extra-params.ts)

Enable it with `"plugins": ["biome-plugin-suitescript/noExtraParams"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
