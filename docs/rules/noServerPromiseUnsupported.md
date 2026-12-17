<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's entry in scripts/rule-sources.ts (description, sources,
  opt-in reason) or the fixture and cases in test/cases.ts, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noServerPromiseUnsupported`

No `.promise()` in a server script on a module other than `N/dataStore`, `N/email` and `N/record` (both verified to work, though Oracle does not list them), `N/http`, `N/https`, `N/llm`, `N/query`, `N/search` and `N/transaction`; `N/file` and `N/render` have no server promises.

- **Severity:** error
- **Presets:** recommended, all

## Example

Flagged when this rule alone is enabled:

```js
await file.load.promise({ id: 1 });
```

Reported as error: file.load.promise() throws in server scripts: SuiteScript 2.1 supports server-side promises only in N/dataStore, N/email, N/http, N/https, N/llm, N/query, N/record, N/search and N/transaction. Call file.load() instead. (`noServerPromiseUnsupported.js`, line 6).

## Rule source

- Tier 3: [Oracle help: Promises in SuiteScript 2.1 Server Scripts](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/subsect_24165317531.html)
- Verified: [server-promises](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/server-promises.md)
- Verified: [server-promises-record](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/server-promises-record.md)
- Verified: [server-promises-modules](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/server-promises-modules.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noServerPromiseUnsupported"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
