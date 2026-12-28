<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `requireDefineInScript`

A script with `@NScriptType` (server or client) uses `define()`, not a top-level `require([...], cb)` (NetSuite refuses its script record, verified).

- **Severity:** error
- **Presets:** minimal, recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
require(["N/runtime"], (runtime) => {
```

Reported as error: Use define() instead of require(): NetSuite refuses the script record of a script without a define call. (`requireDefineInScript.js`, line 7).

## Rule source

- Tier 0: [ADR 0016](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0016-minimal-reports-only-verified-unrunnable-files.md)
- Tier 3: [Oracle help: invalid script example](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4527901694.html)
- Verified: [client-recalc-entry-point](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/client-recalc-entry-point.md)
- Verified: [unrunnable-entry-scripts](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/unrunnable-entry-scripts.md)

Enable it with `"plugins": ["biome-plugin-suitescript/requireDefineInScript"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
