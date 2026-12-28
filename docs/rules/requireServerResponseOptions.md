<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `requireServerResponseOptions`

Required `response.setHeader`/`write`/`writeFile`/... options are present.

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
context.response.setHeader({ name: 'X-Missing' });
```

Reported as error: setHeader() needs the 'value' option. (`r-server.js`, line 10).

## Details

Only calls on the `response` of a Suitelet's `onRequest` context, or on a variable that holds only that, are checked. A method of the same name on any other object, such as a helper function's parameter, is not.

## Rule source

- Tier 2: [headintheclouddev `N/http`](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/47f906986ddf44e251ca91c10fdddeb88bb54a57/N/http.d.ts)
- Tier 3: [Oracle help: ServerResponse](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4567652689.html)

Enable it with `"plugins": ["biome-plugin-suitescript/requireServerResponseOptions"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
