<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noRestletStringReturn`

No string returned from a RESTlet entry point in a file tagged `@NApiVersion` 2.0 or 2.x: 2.0 JSON-encodes it again for JSON callers, 2.1 does not.

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
return JSON.stringify({ name: params.name });
```

Reported as error: This file is tagged @NApiVersion 2.0: a string returned from a RESTlet reaches callers that send Content-Type application/json JSON-encoded a second time, and SuiteScript 2.1 sends it as is. Retagging it to 2.1, or running it as 2.1, silently changes the response: return an object instead, or update the callers when you retag. (`noRestletStringReturn.js`, line 11).

## Rule source

- Tier 0: [ADR 0004](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0004-assume-suitescript-2-1-only.md)
- Tier 3: [Oracle help: String Differences for RESTlet Post Method](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/subsect_159526606165.html)
- Verified: [restlet-string-return](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/restlet-string-return.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noRestletStringReturn"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
