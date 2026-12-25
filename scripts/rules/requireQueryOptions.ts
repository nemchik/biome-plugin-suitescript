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
  ],
  description:
    "Required `createColumn`/`createCondition`/`createSort` options (`fieldId` or `formula`, `type` with `formula`, ...) are present",
  details:
    "Only calls on an object the file traces to `N/query` are checked: the module, `query.create()`, `query.load()`, a query's `root` or join, and a variable that holds only one of these. A method of the same name on any other object, such as a helper function's parameter, is not.",
  preset: "recommended",
  sources: [typings("query"), help("Query.createColumn", "section_1510780373")],
} satisfies RuleData;
