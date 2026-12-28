<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noAmdNameInScript`

A script with `@NScriptType` (server or client) gives its first `define` no module id (NetSuite refuses its script record, verified).

- **Severity:** error
- **Presets:** minimal, recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
define("named", ["N/ui/serverWidget"], (serverWidget) => ({
```

Reported as error: No AMD module name in a script: NetSuite refuses its script record. Delete the name. (`noAmdNameInScript.js`, line 7).

## Rule source

- Tier 0: [ADR 0016](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0016-minimal-reports-only-verified-unrunnable-files.md)
- Tier 4: [btonasse `no-amd-name`](https://github.com/btonasse/eslint-plugin-suitescript/blob/master/lib/rules/no-amd-name.js)
- Tier 4: [amd `no-name`](https://github.com/acdvs/eslint-plugin-amd/blob/main/lib/rules/no-name.ts)
- Verified: [amd-module-loading](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/amd-module-loading.md)
- Verified: [client-recalc-entry-point](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/client-recalc-entry-point.md)
- Verified: [unrunnable-entry-scripts](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/unrunnable-entry-scripts.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noAmdNameInScript"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
