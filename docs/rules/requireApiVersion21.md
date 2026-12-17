<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's entry in scripts/rule-sources.ts (description, sources,
  opt-in reason) or the fixture and cases in test/cases.ts, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `requireApiVersion21`

Every file, custom modules included, declares `@NApiVersion 2.1`.

- **Severity:** warn
- **Presets:** none (opt-in)
- **Opt-in:** Oracle makes `@NApiVersion` optional on custom modules, and under a 2.1 script an untagged or 2.0-tagged module runs as 2.1 (verified; a 2.0 script record ran on Rhino); turn it on to require 2.1 everywhere before 2028.2

## Example

Flagged when this rule alone is enabled:

```js
define(["N/record"], (record) => {
```

Reported as warning: Missing @NApiVersion 2.1 tag: this project requires it on every file, custom modules included. (`requireApiVersion21.js`, line 2).

## Rule source

- Tier 3: [Oracle help: JSDoc tags](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/bridgehead_4387808822.html)
- Verified: [engine-untagged](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/engine-untagged.md)
- Verified: [engine-tagged-2-0](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/engine-tagged-2-0.md)
- Verified: [engine-module-under-2-0-entry](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/engine-module-under-2-0-entry.md)
- Verified: [engine-20-to-21-switch](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/engine-20-to-21-switch.md)

Enable it with `"plugins": ["biome-plugin-suitescript/requireApiVersion21"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
