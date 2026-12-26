<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data file in scripts/rules/ (description, details, sources,
  preset, cases) or its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noSuiteQLFetchAfterUnion`

No `FETCH FIRST` directly after a `UNION`, `INTERSECT` or `MINUS` in SuiteQL: NetSuite ignores it without an error (verified).

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
query.runSuiteQL({ query: "SELECT id FROM customer UNION ALL SELECT id FROM vendor FETCH FIRST 10 ROWS ONLY" });
```

Reported as error: A FETCH directly after a UNION, INTERSECT or MINUS does not limit the rows in SuiteQL, and often gives no error: put the set in a subquery, and the ORDER BY and the FETCH outside it. (`noSuiteQLFetchAfterUnion.js`, line 14).

## Details

Every row comes back. Put the set in a subquery, and the `ORDER BY` and the `FETCH` outside it, which limits all the rows (verified; the `ORDER BY` for the two unions). An `ORDER BY` with a column name that stays in the subquery may fail:

```sql
SELECT id FROM (
  SELECT id FROM customer UNION ALL SELECT id FROM vendor
) ORDER BY id FETCH FIRST 10 ROWS ONLY
```

It reports `FETCH FIRST n ROWS ONLY` and `FETCH NEXT n ROWS ONLY`:

- directly after `UNION`, `UNION ALL`, `INTERSECT` or `MINUS`, and for the two unions also after `ORDER BY 1`. With a column name in the `ORDER BY` the tested unions failed to parse instead; a simpler one was seen to return every row, through the AI connector only. Both are reported, and the query above fixes both.
- after a union in parentheses: `(... UNION ...) FETCH FIRST 10 ROWS ONLY`.
- in the subquery that holds the union: `SELECT id FROM (... UNION ... FETCH FIRST 10 ROWS ONLY)`.

These were tested with `query.runSuiteQL`, as `FETCH FIRST 1 ROWS ONLY` over literal rows. Unverified, and reported too: other queries and counts, `runSuiteQLPaged`, the `.promise` forms, lower case, `FETCH NEXT` after `INTERSECT` or `MINUS`, a set with different operators, and an `ORDER BY` in the parentheses with the union, before the `FETCH` in them or after them.

It does not report a query that was not tested, or whose answer depends on a value that is not known:

- A branch in parentheses. A last one with a `FETCH` of its own was seen to limit the whole union, through the AI connector only.
- A union in parentheses with an `ORDER BY` after them.
- `INTERSECT` and `MINUS` in parentheses, in a subquery with the `FETCH`, or with an `ORDER BY`.
- A set with a `WITH` or an `OFFSET`, one with the `FETCH` in parentheses that do not directly follow `FROM`, such as `IN (...)`, a bound `FETCH FIRST ? ROWS ONLY`, `ROW` for `ROWS`, a union in double parentheses, and a `;` at the end.
- An interpolated or concatenated part that may hold a clause, a branch or a parenthesis, or that follows `DISTINCT`. One directly after `=`, `<`, `>`, a comma or a keyword such as `SELECT`, `FROM`, `WHERE`, `AND` or `LIKE` is fine, and so are one in quotes, one in inner parentheses and the number of rows.
- `runSuiteQL` on an object that is surely the project's own: one of its modules, one made with `{}` or `new`, or a function or class of the file. On an object that cannot be traced, such as a helper function's parameter, it is reported.

The rule reads the query in the call or in a same-file `const`. It misses one given as `{ query }`, in an options object kept in a `const`, or built with `join()` or `concat()`, and one with a branch or the clause in another `const`.

## Rule source

- Tier 4: [Verification: SuiteQL `FETCH FIRST` after a set operator](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/suiteql-fetch-union.md) (no Oracle source mentions it; the SAFE guide recommends `FETCH FIRST` without this exception)
- Verified: [suiteql-fetch-union](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/suiteql-fetch-union.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noSuiteQLFetchAfterUnion"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
