<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noAmdName`

No module id as the first `define` argument in a library, a script with an implied type or a second `define`.

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
define('a', 'b', () => {});
```

Reported as error: No AMD module name should be provided; delete it, and NetSuite names the module by its path. (`define-shapes.js`, line 3).

## Details

The first `define` of a script with `@NScriptType` is `noAmdNameInScript`'s.

## Rule source

- Tier 4: [btonasse `no-amd-name`](https://github.com/btonasse/eslint-plugin-suitescript/blob/master/lib/rules/no-amd-name.js)
- Tier 4: [amd `no-name`](https://github.com/acdvs/eslint-plugin-amd/blob/main/lib/rules/no-name.ts)
- Verified: [amd-module-loading](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/amd-module-loading.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noAmdName"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
