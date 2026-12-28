<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noSuiteQLLimit`

No `LIMIT` in a literal SuiteQL query, inline or in a same-file `const`: it fails to parse (verified); use `FETCH FIRST n ROWS ONLY` or `ROWNUM`.

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
query.runSuiteQL({ query: "SELECT id FROM customer LIMIT 10" });
```

Reported as error: SuiteQL has no LIMIT, so this query fails to parse: use FETCH FIRST n ROWS ONLY or ROWNUM <= n. Put a UNION, INTERSECT or MINUS in a subquery first, or its rows are not all limited. (`noSuiteQLLimit.js`, line 10).

## Details

A `FETCH FIRST` directly after a top-level `UNION`, `UNION ALL`, `INTERSECT` or `MINUS` is ignored without an error, and `ROWNUM` in the last `UNION ALL` branch limits only that branch. Put the whole set in a subquery and the limit outside it: `SELECT n FROM (... UNION ALL ...) FETCH FIRST 10 ROWS ONLY`. A `LIMIT` in a quoted string, a quoted name or a comment is not reported (that SuiteQL takes comments is unverified).

## Rule source

- Tier 1: [SAFE guide: SuiteQL syntax reminders](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-sdf-safe-guide/references/appendices/appendix-perf-queries.md)
- Verified: [suiteql-syntax](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/suiteql-syntax.md)
- Verified: [suiteql-fetch-union](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/suiteql-fetch-union.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noSuiteQLLimit"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
