import { type RuleData, typingsDirectory } from "../sources.ts";

export default {
  cases: [
    ["r-typings.js", 1],
    ["r-realworld.js", 0],
    ["noPositionalCreateColumn.js", 0],
    ["class-members-parameters.js", 1],
  ],
  description:
    "No literal passed where a module function takes an options object (`record.load('customer', 1)`)",
  details:
    "A string to `search.createColumn()` works (verified) and is left to `noPositionalCreateColumn`.",
  preset: "recommended",
  sources: [typingsDirectory()],
  verifications: ["search-createcolumn-string"],
} satisfies RuleData;
