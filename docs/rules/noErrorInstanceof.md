<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noErrorInstanceof`

No `e instanceof Error` on a caught value: NetSuite errors are not instances of `Error` (verified), so check `e.type === 'error.SuiteScriptError'`.

- **Severity:** warn
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
if (e instanceof Error) log.error({ title: 'failed', details: e.message });
```

Reported as warning: NetSuite errors are not instances of Error, so `e instanceof Error` is false for them; check `e.type === 'error.SuiteScriptError'`. (`noErrorInstanceof.js`, line 11).

## Rule source

- Tier 1: [upgrade skill (conversion guide, property mapping)](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-upgrade/references/conversion-guide.md)
- Tier 1: [upgrade skill (error handling, key changes)](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-upgrade/SKILL.md)
- Tier 2: [headintheclouddev `N/error` (commit 47f9069)](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/47f906986ddf44e251ca91c10fdddeb88bb54a57/N/error.d.ts#L16-L22)
- Tier 2: [headintheclouddev verification: SuiteScriptError shape](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/47f906986ddf44e251ca91c10fdddeb88bb54a57/verification/results/error-suitescripterror-shape.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noErrorInstanceof"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
