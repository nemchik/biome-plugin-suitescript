import { help, type RuleData } from "../sources.ts";

export default {
  description: "A query column cannot set both `fieldId` and `formula`",
  details:
    "Oracle says the two cannot be set at the same time. A column that sets both throws `MUTUALLY_EXCLUSIVE_ARGUMENTS` when it is created (verified in a RESTlet).",
  example: "pages-bad.js",
  preset: "recommended",
  sources: [
    help("Column.fieldId", "section_1510788976"),
    help("Column.formula", "section_1510789062"),
  ],
  verifications: ["query-column-field-and-formula"],
} satisfies RuleData;
