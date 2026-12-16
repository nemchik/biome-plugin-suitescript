<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's entry in scripts/rule-sources.ts (description, sources,
  opt-in reason) or the fixture and cases in test/cases.ts, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noServerPromiseUnsupported`

No `.promise()` in a server script on a module other than `N/dataStore`, `N/http`, `N/https`, `N/llm`, `N/query`, `N/search` and `N/transaction`.

- **Severity:** error
- **Presets:** recommended, all

## Example

Flagged when this rule alone is enabled:

```js
await record.load.promise({ type: 'customer', id: 1 });
```

Reported as error: record.load.promise() throws in server scripts: SuiteScript 2.1 supports server-side promises only in N/dataStore, N/http, N/https, N/llm, N/query, N/search and N/transaction. Call record.load() instead. (`noServerPromiseUnsupported.js`, line 3).

## Rule source

- Tier 3: [Oracle help: Promises in SuiteScript 2.1 Server Scripts](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/subsect_24165317531.html)

Enable it with `"plugins": ["biome-plugin-suitescript/noServerPromiseUnsupported"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
