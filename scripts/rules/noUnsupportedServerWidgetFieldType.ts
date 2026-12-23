import { help, type RuleData, typings } from "../sources.ts";

export default {
  cases: [
    ["r-server.js", 2],
    ["matrix-split-after-dot.js", 1],
  ],
  description:
    "No `DATETIME` in `addField` and no unsupported type in `List.addColumn`",
  preset: "recommended",
  sources: [
    typings("ui/serverWidget"),
    help("serverWidget.FieldType", "section_4332671056"),
  ],
  verifications: ["serverwidget-options"],
} satisfies RuleData;
