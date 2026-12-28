<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noErrorStringify`

No `JSON.stringify` of an `Error` created with a message (`new Error('x')`): SuiteScript 2.1 drops the non-enumerable `message`.

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
log.error('a', JSON.stringify(new Error('Order not found')));
```

Reported as error: JSON.stringify() drops the message of an Error created with an argument in SuiteScript 2.1; serialise { name, message } explicitly. (`noErrorStringify.js`, line 4).

## Rule source

- Tier 3: [Oracle help: Error Object Properties](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/subsect_158755291553.html)
- Verified: [error-serialisation](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/error-serialisation.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noErrorStringify"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
