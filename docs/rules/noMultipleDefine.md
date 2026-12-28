<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noMultipleDefine`

A module calls `define()` only once: NetSuite uses what the first returns and ignores the rest.

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
define('named', ['N/record', 'N/bogus'], (record) => {
```

Reported as error: A module can call define() only once: NetSuite uses what the first returns and ignores what the rest return, and a nested one can make every run fail. (`minimal-second-define.js`, line 11).

## Details

Oracle requires one `define` of a script. A nested one can make every run fail (verified).

## Rule source

- Tier 3: [Oracle help: entry point validation](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/chapter_4527904430.html)
- Tier 3: [Oracle help: validation errors](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4503568059.html)
- Verified: [unrunnable-entry-scripts](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/unrunnable-entry-scripts.md)
- Verified: [library-load-define-shapes](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/library-load-define-shapes.md)
- Verified: [compiled-entry-point-shapes](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/compiled-entry-point-shapes.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noMultipleDefine"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
