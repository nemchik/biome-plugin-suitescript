<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `requireClientValidateReturn`

`saveRecord` and `validate*` return a value on every path, or NetSuite blocks the save or the change, and none of them is `async`.

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
const saveRecord = () => {
```

Reported as error: 'saveRecord' must return true or false. (`client-validate.js`, line 5).

## Details

The block without a value is verified for `saveRecord` and `validateField`. That NetSuite blocks a `validateLine`, `validateInsert` or `validateDelete` without one the same way is unverified. NetSuite treats the promise an `async` one returns as true (verified for all five).

A function with another name is checked too when the module returns, exports or sets it as a validator: `return { saveRecord: checkSave }`, or `exports.saveRecord = checkSave` (that NetSuite reads `exports` is verified for server scripts, not for client scripts). The rule cannot follow a function that comes from a call (`saveRecord: wrap(checkSave)`), another object (`saveRecord: Handler.saveRecord`), a class or another file, or a variable that is assigned again.

## Rule source

- Tier 2: [headintheclouddev `N/types` (commit 47f9069)](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/47f906986ddf44e251ca91c10fdddeb88bb54a57/N/types.d.ts#L151-L160)
- Tier 2: [headintheclouddev verification: async entry points](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/47f906986ddf44e251ca91c10fdddeb88bb54a57/verification/results/async-entry-points.md)
- Tier 3: [Oracle help: saveRecord](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4410693749.html)
- Tier 3: [Oracle help: validateField](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4410693152.html)
- Verified: [client-validate-async](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/client-validate-async.md)
- Verified: [client-validate-no-return](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/client-validate-no-return.md)

Enable it with `"plugins": ["biome-plugin-suitescript/requireClientValidateReturn"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
