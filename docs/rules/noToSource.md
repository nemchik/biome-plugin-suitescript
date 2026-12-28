<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noToSource`

No `toSource()`: it throws in SuiteScript 2.1 (verified in a server script, unverified in a client script).

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
log.debug('Transaction', Transaction.toSource());
```

Reported as error: toSource() throws in SuiteScript 2.1; use JSON.stringify() or toString() instead. (`noToSource.js`, line 7).

## Rule source

- Tier 3: [Oracle help: The toSource Method](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/subsect_159526567170.html)
- Verified: [to-source](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/to-source.md)
- Verified: [client-globals-and-record-id](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/client-globals-and-record-id.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noToSource"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
