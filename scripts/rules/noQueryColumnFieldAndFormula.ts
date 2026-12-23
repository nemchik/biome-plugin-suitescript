import { help, type RuleData } from "../sources.ts";

export default {
  description: "A query column cannot set both `fieldId` and `formula`",
  details:
    "Oracle says so. What NetSuite does with a column that sets both is unverified.",
  example: "pages-bad.js",
  preset: "recommended",
  sources: [
    help("Column.fieldId", "section_1510788976"),
    help("Column.formula", "section_1510789062"),
  ],
} satisfies RuleData;
