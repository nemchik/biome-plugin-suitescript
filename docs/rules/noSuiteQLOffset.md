<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noSuiteQLOffset`

No `OFFSET n ROWS` in SuiteQL: NetSuite ignores it without an error (verified), so no row is skipped.

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
query.runSuiteQL({ query: "SELECT id FROM customer ORDER BY id OFFSET 10 ROWS FETCH NEXT 10 ROWS ONLY" });
```

Reported as error: SuiteQL ignores OFFSET without an error, so no row is skipped: page with runSuiteQLPaged and no OFFSET, or with ROWNUM in a subquery. (`noSuiteQLOffset.js`, line 19).

## Details

So a loop that pages with `OFFSET` would read the first rows each time, and one that waits for an empty page may never stop (inferred: no loop was run). Oracle's sources disagree about `OFFSET`, and a test settled it: [C-042](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/contradictions.md#c-042). It was tested as `OFFSET n ROWS` after an `ORDER BY`; `ROW`, a query with no `ORDER BY` and the `.promise` forms are reported too, but are unverified. Lower case and an `OFFSET` after a join were seen to be ignored only through the AI connector, not in a script.

To page, use `runSuiteQLPaged` without an `OFFSET`, or number the sorted rows with `ROWNUM` in a subquery:

```sql
SELECT id FROM (
  SELECT x.id AS id, ROWNUM AS rn
  FROM (SELECT id FROM customer ORDER BY id) x
  WHERE ROWNUM <= ?
) WHERE rn > ?
```

With `params: [20, 10]` it gives rows 11 to 20. Name the columns at each level: when the inner query selects `x.*`, a named column in the outer one fails with `Unknown identifier`.

The rule reads the query in the call or in a same-file `const`, also when values are interpolated or concatenated into it. An offset whose value is not known is reported even though it may be 0, as on a first page: no other page works. It does not report:

- `OFFSET ? ROWS`. A bound offset is not ignored: the query fails to parse, so it stops with an error instead of returning the wrong rows (verified).
- `OFFSET n` without `ROW` or `ROWS`, which fails to parse too (seen through the AI connector).
- `OFFSET 0 ROWS`, which skips nothing.
- `runSuiteQL` on an object that is surely the project's own: one of its modules, one made with `{}` or `new`, or a function or class of the file. On an object that cannot be traced, such as a helper function's parameter, it is reported.

It misses an `OFFSET` when the query is given as `{ query }`, a name in parentheses, an options object kept in a `const`, or a value with a TypeScript assertion around it, when `join()` or `concat()` builds it, and when the clause, or part of it, is in a conditional or in another `const`.

## Rule source

- Tier 1: [AI connector skill: SuiteQL checklist](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-ai-connector-instructions/SKILL.md)
- Verified: [suiteql-syntax](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/suiteql-syntax.md)
- Verified: [suiteql-offset-params](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/suiteql-offset-params.md)
- Verified: [suiteql-offset-paged](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/suiteql-offset-paged.md)
- Verified: [suiteql-rownum-paging](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/suiteql-rownum-paging.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noSuiteQLOffset"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
