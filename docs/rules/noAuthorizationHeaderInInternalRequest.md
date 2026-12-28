<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noAuthorizationHeaderInInternalRequest`

No `Authorization` header in `https.requestRestlet`/`requestSuitelet`/`requestSuiteTalkRest`.

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
https.requestRestlet({ scriptId: 'a', deploymentId: 'b', headers: { Authorization: 'x', 'Content-Type': 'text/plain' } });
```

Reported as error: Do not set an Authorization header; NetSuite adds authentication to internal requests. (`r-server.js`, line 22).

## Details

Only an `https` that the file traces to `N/https` is checked, not a helper function's parameter of that name.

## Rule source

- Tier 2: [headintheclouddev `N/https`](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/47f906986ddf44e251ca91c10fdddeb88bb54a57/N/https.d.ts)
- Tier 3: [Oracle help: https.requestRestlet](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_159139340774.html)

Enable it with `"plugins": ["biome-plugin-suitescript/noAuthorizationHeaderInInternalRequest"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
