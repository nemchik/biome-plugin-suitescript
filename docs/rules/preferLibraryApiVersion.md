<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `preferLibraryApiVersion`

A library (a module that is not a script) has an `@NApiVersion` tag, which Oracle makes optional there.

- **Severity:** warn
- **Presets:** strict
- **Preference rule:** [why it exists and when to leave it off](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0019-preference-rules-say-why-they-exist.md#preferlibraryapiversion)

## Example

Flagged when this rule alone is enabled:

```js
define(["N/record"], (record) => {
```

Reported as warning: This library has no @NApiVersion tag; add @NApiVersion 2.1 to say which version it is written for. (`preferLibraryApiVersion.js`, line 2).

## Details

It reports a library only when it is SuiteScript: `define()` is a statement at the top level of the file, or the file names an `N/` module in a `define()`, an `import`, an `export ... from` or a `require()`. A UMD library, whose `define()` is behind a check, is not reported when it names no `N/` module: that code also runs outside NetSuite, and most often someone else wrote it. Nor is a file that calls `require()` and is no module: `requireDefine` reports a top-level `require([...])` in place of `define`.

## Rule source

- Tier 3: [Oracle help: JSDoc tags](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/bridgehead_4387808822.html)
- Verified: [engine-untagged](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/engine-untagged.md)
- Verified: [engine-tagged-2-0](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/engine-tagged-2-0.md)
- Verified: [engine-module-under-2-0-entry](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/engine-module-under-2-0-entry.md)
- Verified: [engine-20-to-21-switch](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/engine-20-to-21-switch.md)

Enable it with `"plugins": ["biome-plugin-suitescript/preferLibraryApiVersion"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
