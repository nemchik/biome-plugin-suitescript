<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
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

Members that a NetSuite account was seen to have, though the type definitions omit them, are not reported. Two enums are not checked at all, because no one list of their members is right everywhere: `query.Type`, whose members changed with the role's permissions in our runs ("Depending on your account, role, and enabled features, some of these values may not be available", says [Oracle's page](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1510878994.html)) and `Currency` of `N/format/i18n` (its values depend on the company, say the type definitions). So a misspelled name in either is not reported.

## Rule source

- Tier 2: [headintheclouddev `N/*`](https://github.com/headintheclouddev/typings-suitescript-2.1/tree/47f906986ddf44e251ca91c10fdddeb88bb54a57/N)
- Verified: [crypto-hashalg](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/crypto-hashalg.md)
- Verified: [serverwidget-options](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/serverwidget-options.md)
- Verified: [record-type-members](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/record-type-members.md)
- Verified: [module-enum-entries](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/module-enum-entries.md)
- Verified: [query-type-members](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/query-type-members.md)
- Verified: [query-type-members-administrator](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/query-type-members-administrator.md)
- Verified: [query-type-members-more](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/query-type-members-more.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noInvalidEnumMember"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
