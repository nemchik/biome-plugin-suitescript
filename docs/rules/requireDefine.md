<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `requireDefine`

A file uses `define()`, not a top-level `require([...], cb)`: a library with one loads as `undefined` (verified).

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
require(['N/record'], (record) => {
```

Reported as error: Use define() instead of require(); NetSuite rejects an entry point script without a define call, and a library loads as undefined. (`require-only.js`, line 1).

## Details

A script with `@NScriptType` is `requireDefineInScript`'s.

## Rule source

- Tier 3: [Oracle help: invalid script example](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4527901694.html)
- Verified: [library-load-define-shapes](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/library-load-define-shapes.md)

Enable it with `"plugins": ["biome-plugin-suitescript/requireDefine"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
