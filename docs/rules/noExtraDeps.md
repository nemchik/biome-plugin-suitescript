<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noExtraDeps`

An `N/` module listed after the last callback parameter (it loads but is unused).

- **Severity:** warn
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
define(['N/record', 'N/search'], (record) => record);
```

Reported as warning: Excess module name 'N/search'. (`define-shapes.js`, line 10).

## Rule source

- Tier 4: [btonasse `no-extra-modules`](https://github.com/btonasse/eslint-plugin-suitescript/blob/master/lib/rules/no-extra-modules.js)
- Tier 4: [amd `no-extra-deps`](https://github.com/acdvs/eslint-plugin-amd/blob/main/lib/rules/no-extra-deps.ts)

Enable it with `"plugins": ["biome-plugin-suitescript/noExtraDeps"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
