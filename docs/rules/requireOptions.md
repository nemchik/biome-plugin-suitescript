<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `requireOptions`

Every required option of a module function (`record.load`, `search.create`, `email.send`, ...) is present.

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
record.load({ type: record.Type.CUSTOMER });
```

Reported as error: record.load() needs the 'id' option. (`r-typings.js`, line 3).

## Details

The type definitions say which options are required. That a call without one throws is verified in a RESTlet for `https.requestSuitelet` (`scriptId`, `deploymentId`), `crypto.createHmac` (`key`), and, with an empty options object, `action.execute` (the error names `recordType`), `documentCapture.documentToText` and `documentCapture.documentToStructure` (`file`), `machineTranslation.translate` (`targetLanguage`), `https.get` and `http.get` (`url`). It is also verified, with one option left out at a time, for `record.load`, `search.create`, `search.lookupFields` and the functions of `N/format`, `N/render` and `N/url`. The error is `SSS_MISSING_REQD_ARGUMENT`, but another one for `render.xmlToPdf` and the functions of `N/url`. `params` of `url.format` is not reported: the type definitions and Oracle's page require it, but the call works without it. For the other functions and options it is unverified, inferred from those pages.

## Rule source

- Tier 2: [headintheclouddev `N/*`](https://github.com/headintheclouddev/typings-suitescript-2.1/tree/47f906986ddf44e251ca91c10fdddeb88bb54a57/N)
- Verified: [https-request-suitelet](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/https-request-suitelet.md)
- Verified: [crypto-hmac-algorithms](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/crypto-hmac-algorithms.md)
- Verified: [server-promises-other-modules](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/server-promises-other-modules.md)
- Verified: [https-plain-http-url](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/https-plain-http-url.md)
- Verified: [require-options-missing](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/require-options-missing.md)

Enable it with `"plugins": ["biome-plugin-suitescript/requireOptions"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
