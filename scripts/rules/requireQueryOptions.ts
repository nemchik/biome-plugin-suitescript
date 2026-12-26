import { help, type RuleData, typings } from "../sources.ts";

export default {
  cases: [
    ["r-server.js", 4],
    ["r-define-variable.js", 0],
    ["r-realworld.js", 0],
    ["own-define-search-column.js", 0],
    ["traced-calls-named.js", 0],
    ["matrix-split-after-dot.js", 1],
    ["options-untraced-no-suitescript.js", 0],
    ["options-untraced-search.js", 0],
    ["options-untraced-alias.js", 0],
    ["options-untraced-values.js", 0],
    ["options-untraced-stub.js", 0],
    ["options-untraced-parameter.js", 0],
    ["options-untraced-redeclared.js", 0],
    ["options-untraced-same-name.js", 0],
    ["requireQueryOptions-traced.js", 9],
    ["requireQueryOptions-imported.js", 2],
    ["requireQueryOptions-inline.js", 3],
    ["options-computed-keys.js", 4],
  ],
  description:
    "Required `createColumn`/`createCondition`/`createSort` options (`fieldId` or `formula`, `type` with `formula`, ...) are present",
  details:
    "Only calls on an object the file traces to `N/query` are checked: the module, `query.create()`, `query.load()`, a query's `root` or join, and a variable that holds only one of these. A method of the same name on any other object, such as a helper function's parameter, is not.\n\nA column written as an object in the `columns` of `query.create()` is checked too, for a `formula` without a `type`. That throws `INVALID_FORMULA_TYPE`, as it does in `createColumn()` (verified in a RESTlet: a constant string in both, and a constant number, a field and two functions in `createColumn()`; other formulas are unverified, inferred from that). The type definitions make the `type` optional, and Oracle's page says both ([C-061](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/contradictions.md#c-061)). `createCondition()` with a `formula` and no `type` is reported too, and throws the same error (verified with six formulas, [C-062](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/contradictions.md#c-062)).\n\nNot checked: a condition with a `formula` and no `operator`, which NetSuite refuses ([C-063](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/contradictions.md#c-063)), the `condition` and `sort` options of `query.create()`, where a `formula` without a `type` throws too, a column there that also has a `fieldId` ([`noQueryColumnFieldAndFormula`](noQueryColumnFieldAndFormula.md) reports it, unless one of the two keys is computed), a list of columns held in a variable or under a computed key, and an object with a spread or a computed key that is not one plain string (`['type']`).",
  preset: "recommended",
  sources: [
    typings("query"),
    help("Query.createColumn", "section_1510780373"),
    help("query.create", "section_1510275581"),
  ],
  verifications: [
    "query-column-field-and-formula",
    "query-condition-sort-formula-type",
  ],
} satisfies RuleData;
