<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's entry in scripts/rule-sources.ts (description, sources,
  opt-in reason) or the fixture and cases in test/cases.ts, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noErrorInstanceof`

No `e instanceof Error` on a caught value: a NetSuite error is a plain object, so the test is false for it (verified); test `e.type === 'error.SuiteScriptError'`.

- **Severity:** error
- **Presets:** none (opt-in)
- **Opt-in:** a `catch` can also see a plain JavaScript error, for which the test is right, and the rule cannot tell which one the `try` throws

## Example

Flagged when this rule alone is enabled:

```js
if (e instanceof Error) log.error({ title: 'failed', details: e.message });
```

Reported as error: A NetSuite error is not an instance of Error, so `e instanceof Error` is false for it; test `e.type === 'error.SuiteScriptError'` instead. (`noErrorInstanceof.js`, line 11).

## Rule source

- Tier 0: [ADR 0005](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0005-guessing-rules-are-in-no-preset.md)
- Tier 2: [headintheclouddev `N/error` (commit 47f9069)](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/47f906986ddf44e251ca91c10fdddeb88bb54a57/N/error.d.ts#L16-L22)
- Tier 2: [headintheclouddev verification: SuiteScriptError shape](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/47f906986ddf44e251ca91c10fdddeb88bb54a57/verification/results/error-suitescripterror-shape.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noErrorInstanceof"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
