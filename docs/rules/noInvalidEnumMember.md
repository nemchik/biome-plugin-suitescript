<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data file in scripts/rules/ (description, details, sources,
  preset, cases) or its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noInvalidEnumMember`

A member of a module enum (`record.Type.CUSTOMR`) is one the type definitions list.

- **Severity:** warn
- **Presets:** strict

## Example

Flagged when this rule alone is enabled:

```js
record.Type.CUSTOMR;
```

Reported as warning: CUSTOMR is not a member of record.Type. (`r-typings.js`, line 7).

## Details

Members that a NetSuite account was seen to have, though the type definitions omit them, are not reported. The list can still lack a real member: which ones `query.Type` has depends on the role the script runs as, so a name neither the type definitions nor the verification lists (`query.Type.SALES_ORDER` is one) is reported even where it exists. So is a currency in `Currency` of `N/format/i18n` that the type definitions lack, because that enum depends on the account.

## Rule source

- Tier 2: [headintheclouddev `N/*`](https://github.com/headintheclouddev/typings-suitescript-2.1/tree/47f906986ddf44e251ca91c10fdddeb88bb54a57/N)
- Verified: [crypto-hashalg](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/crypto-hashalg.md)
- Verified: [serverwidget-options](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/serverwidget-options.md)
- Verified: [record-type-members](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/record-type-members.md)
- Verified: [module-enum-entries](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/module-enum-entries.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noInvalidEnumMember"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
