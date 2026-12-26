import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["pages-bad.js", 1],
    ["traced-calls.js", 3],
    ["traced-calls-named.js", 3],
    ["traced-calls-untraced.js", 0],
    ["traced-calls-own.js", 0],
    ["options-computed-keys.js", 2],
  ],
  description: "A query column cannot set both `fieldId` and `formula`",
  details:
    "Oracle says the two cannot be set at the same time. A column that sets both throws `MUTUALLY_EXCLUSIVE_ARGUMENTS` when it is created (verified in a RESTlet). Checked in the `columns` of `query.create()`, and in `createColumn()` on a query the file traces to `N/query`, not in other objects with `columns`.",
  example: "pages-bad.js",
  preset: "recommended",
  sources: [
    help("Column.fieldId", "section_1510788976"),
    help("Column.formula", "section_1510789062"),
  ],
  verifications: ["query-column-field-and-formula"],
} satisfies RuleData;
