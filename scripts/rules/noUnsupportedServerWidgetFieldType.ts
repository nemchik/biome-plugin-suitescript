import { help, type RuleData, typings } from "../sources.ts";

export default {
  cases: [
    ["r-server.js", 2],
    ["matrix-split-after-dot.js", 1],
    ["own-object-no-suitescript.js", 0],
    ["own-object-suitelet.js", 0],
    ["own-object-named-factory.js", 1],
    ["own-object-helpers.js", 2],
  ],
  description:
    "No `DATETIME` in `addField` and no unsupported type in `List.addColumn`",
  details:
    "Only a type that the file traces to `N/ui/serverWidget`'s `FieldType` is checked, and not in a call on one of the project's own modules or objects.",
  preset: "recommended",
  sources: [
    typings("ui/serverWidget"),
    help("serverWidget.FieldType", "section_4332671056"),
  ],
  verifications: ["serverwidget-options"],
} satisfies RuleData;
