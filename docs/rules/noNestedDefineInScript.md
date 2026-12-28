<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noNestedDefineInScript`

A server script with `@NScriptType` has no `define([], factory)` statement directly in its `define()` factory.

- **Severity:** error
- **Presets:** minimal, recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
define([], () => ({ other: ready }));
```

Reported as error: Move this define() out of the script's define() factory: NetSuite creates the script record, but every run fails with "Mismatched anonymous define() module". (`noNestedDefineInScript.js`, line 11).

## Details

Every run fails with "Mismatched anonymous define() module" (verified).

## Rule source

- Tier 0: [ADR 0016](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0016-minimal-reports-only-verified-unrunnable-files.md)
- Tier 3: [Oracle help: entry point validation](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/chapter_4527904430.html)
- Verified: [compiled-entry-point-shapes](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/compiled-entry-point-shapes.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noNestedDefineInScript"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
