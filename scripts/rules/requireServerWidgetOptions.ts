import { help, type RuleData, typings } from "../sources.ts";

export default {
  cases: [
    ["r-server.js", 3],
    ["matrix-split-calls-response.js", 1],
    ["matrix-split-after-dot.js", 2],
  ],
  description:
    "Required `addField`/`addButton`/`addSublist`/`addColumn`/... options (`id`, `label`, `type`, ...) are present",
  preset: "recommended",
  sources: [
    typings("ui/serverWidget"),
    help("N/ui/serverWidget", "section_4321345532"),
  ],
  verifications: ["serverwidget-options"],
} satisfies RuleData;
