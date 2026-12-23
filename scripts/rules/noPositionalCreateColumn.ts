import { type RuleData, upgrade } from "../sources.ts";

export default {
  cases: [
    ["noPositionalCreateColumn.js", 4],
    ["r-realworld.js", 1],
  ],
  description:
    "`search.createColumn()` takes an options object (`{ name, join }`), not a field id and join (`createColumn('email', 'salesrep')`)",
  details:
    "The string form works (verified), but SuiteScript 2.1 uses options objects.",
  preset: "recommended",
  sources: [upgrade("upgrade skill", "references/breaking-changes.md")],
  verifications: ["search-createcolumn-string"],
} satisfies RuleData;
