import { type RuleData, typingsDirectory } from "../sources.ts";

export default {
  cases: [
    ["r-typings.js", 1],
    ["r-realworld.js", 0],
    ["preferCreateColumnOptions.js", 0],
  ],
  description:
    "No literal passed where a module function takes an options object (`record.load('customer', 1)`); a string to `search.createColumn()` works (verified) and is left to `preferCreateColumnOptions`",
  preset: "recommended",
  sources: [typingsDirectory()],
  verifications: ["search-createcolumn-string"],
} satisfies RuleData;
