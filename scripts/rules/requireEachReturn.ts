import { learning, type RuleData, typingsResult, upgrade } from "../sources.ts";

export default {
  cases: [
    ["r-server.js", 3],
    ["matrix-split-calls.js", 1],
    ["matrix-split-after-dot.js", 1],
    ["requireEachReturn-spaced.js", 2],
  ],
  description:
    "A `.run().each` or `.iterator().each` callback, or its `.each.promise` form, returns a value (`true` to continue)",
  details:
    "To read one search row, use `getRange({ start: 0, end: 1 })` instead.",
  preset: "recommended",
  sources: [upgrade(), learning(), typingsResult("server-promise-apis")],
  // getRange returns the rows from start up to, not including, end: a search returned a row
  // for { start: 0, end: 1 }, and five for { start: 0, end: 5 }.
  verifications: ["governance-lookup-fields", "search-createcolumn-string"],
} satisfies RuleData;
