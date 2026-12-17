<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's entry in scripts/rule-sources.ts (description, sources,
  opt-in reason) or the fixture and cases in test/cases.ts, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noDeprecatedMember`

No module member or option the type definitions tag `@deprecated` (`error` for `https.requestSuitelet({ external })`, which throws; the rest unverified).

- **Severity:** error
- **Presets:** recommended, all

## Example

Flagged when this rule alone is enabled:

```js
llm.generateText({ ociConfig: { compartmentId: 'c' }, prompt: 'p' });
```

Reported as warning: The 'ociConfig' option of llm.generateText() is deprecated in the type definitions. As of 2026.2, the ociConfig object is no longer supported for SuiteScript AI APIs. Providing it doesn't generate an error, but the values are ignored. (`noDeprecatedMember.js`, line 18).

## Rule source

- Tier 2: [headintheclouddev `N/*`](https://github.com/headintheclouddev/typings-suitescript-2.1/tree/47f906986ddf44e251ca91c10fdddeb88bb54a57/N)
- Verified: [https-request-suitelet](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/https-request-suitelet.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noDeprecatedMember"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
