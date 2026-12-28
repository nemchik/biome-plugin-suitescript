<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noDeprecatedMember`

No module member or option the type definitions tag `@deprecated`.

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
https.requestSuitelet({ deploymentId: 'customdeploy_a', external: true, scriptId: 'customscript_a' });
```

Reported as error: https.requestSuitelet() throws when given 'external': the option is no longer supported. The options.external parameter was removed in NetSuite 2024.1. https.requestSuitelet(options) can only call internal Suitelets in trusted contexts for authenticated users. (`noDeprecatedMember.js`, line 15).

## Details

It is an `error` for `https.requestSuitelet({ external })`, which throws. The rest are unverified.

## Rule source

- Tier 2: [headintheclouddev `N/*`](https://github.com/headintheclouddev/typings-suitescript-2.1/tree/47f906986ddf44e251ca91c10fdddeb88bb54a57/N)
- Verified: [https-request-suitelet](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/https-request-suitelet.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noDeprecatedMember"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
