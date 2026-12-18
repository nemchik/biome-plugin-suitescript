<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's entry in scripts/rule-sources.ts (description, sources,
  opt-in reason) or the fixture and cases in test/cases.ts, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noSuiteQLLimit`

No `LIMIT` in a literal SuiteQL query, inline or in a same-file `const`: it fails to parse (verified); use `FETCH FIRST n ROWS ONLY` or `ROWNUM`.

- **Severity:** error
- **Presets:** recommended, all

## Example

Flagged when this rule alone is enabled:

```js
query.runSuiteQL({ query: "SELECT id FROM customer LIMIT 10" });
```

Reported as error: SuiteQL has no LIMIT, so this query fails to parse: use FETCH FIRST n ROWS ONLY or ROWNUM <= n. (`noSuiteQLLimit.js`, line 10).

## Rule source

- Tier 1: [SAFE guide: SuiteQL syntax reminders](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-sdf-safe-guide/references/appendices/appendix-perf-queries.md)
- Verified: [suiteql-syntax](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/suiteql-syntax.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noSuiteQLLimit"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
