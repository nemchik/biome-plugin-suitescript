<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's entry in scripts/rule-sources.ts (description, sources,
  opt-in reason) or the fixture and cases in test/cases.ts, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `requireApiVersion21`

Every file, custom modules included, declares `@NApiVersion 2.1`.

- **Severity:** error
- **Presets:** none (opt-in)
- **Opt-in:** Oracle makes `@NApiVersion` optional on custom modules; turn it on to require 2.1 everywhere before 2028.2

## Example

Flagged when this rule alone is enabled:

```js
define(["N/record"], (record) => {
```

Reported as error: Missing @NApiVersion 2.1 tag: this project requires it on every file, custom modules included. (`requireApiVersion21.js`, line 2).

## Rule source

- Tier 3: [Oracle help: JSDoc tags](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/bridgehead_4387808822.html)

Enable it with `"plugins": ["biome-plugin-suitescript/requireApiVersion21"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
