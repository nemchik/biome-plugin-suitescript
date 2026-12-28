<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `preferMatchingModuleNames`

Conventional identifier per `N/` module (`N/record` -> `record`, or `_record` when unused).

- **Severity:** warn
- **Presets:** strict
- **Preference rule:** [why it exists and when to leave it off](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0019-preference-rules-say-why-they-exist.md#prefermatchingmodulenames)

## Example

Flagged when this rule alone is enabled:

```js
define('named', ['N/log', 'N/bogus', './lib.js', 'N/record', 'N/search'], (log, bogus, lib, rec) => {
```

Reported as warning: Identifier for N/record should be 'record'. (`bad.js`, line 1).

## Details

In a file's first `define()`, a factory given by name is followed to its function when the name can hold no other. A factory in parentheses, one built by a call and a UMD wrapper's parameter are not.

The name of an `import type` is not checked: it loads no module, and beside a `define` it can need to differ, since `(record: typeof record)` refers to itself.

## Rule source

- Tier 4: [acdvs `module-vars`](https://github.com/acdvs/eslint-plugin-suitescript/blob/master/lib/rules/module-vars.ts)
- Tier 4: [btonasse `module-vars`](https://github.com/btonasse/eslint-plugin-suitescript/blob/master/lib/rules/module-vars.js)

Enable it with `"plugins": ["biome-plugin-suitescript/preferMatchingModuleNames"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
