import { learning, type RuleData, typingsResult, upgrade } from "../sources.ts";

export default {
  cases: [
    ["r-server.js", 3],
    ["matrix-split-calls.js", 1],
    ["matrix-split-after-dot.js", 1],
    ["requireEachReturn-spaced.js", 2],
    ["own-object-no-suitescript.js", 0],
    ["own-object-suitelet.js", 0],
    ["own-object-named-factory.js", 1],
    ["own-object-destructured.js", 1],
    ["own-object-imported.js", 0],
    ["own-object-library.js", 1],
    ["own-object-empty-tag.js", 1],
    ["own-object-helpers.js", 4],
    ["own-object-map-reduce.js", 1],
  ],
  description:
    "A `.run().each` or `.iterator().each` callback, or its `.each.promise` form, returns a value (`true` to continue)",
  details:
    "To read one search row, use `getRange({ start: 0, end: 1 })` instead. Checked in SuiteScript only, and not on one of the project's own modules or objects (`own.run().each()`, `this`, a `new` one). A search or a summary that a helper function gets as a parameter is.",
  preset: "recommended",
  sources: [upgrade(), learning(), typingsResult("server-promise-apis")],
  // getRange returns the rows from start up to, not including, end: a search returned a row
  // for { start: 0, end: 1 }, and five for { start: 0, end: 5 }.
  verifications: ["governance-lookup-fields", "search-createcolumn-string"],
} satisfies RuleData;
