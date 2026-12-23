import { owasp, type RuleData, typings } from "../sources.ts";

export default {
  cases: [
    ["noHardcodedInternalIds.js", 7],
    ["matrix-mixed-import.ts", 2],
  ],
  description:
    "No numeric internal id passed to `search.load`, `record.load`, `file.load` and others; use a script parameter or a script id",
  details: "The other calls are `render.mergeEmail` and `setTemplateById`.",
  preset: "recommended",
  sources: [
    owasp(
      "OWASP skill, environment-specific values",
      "references/05-security-misconfiguration.md",
    ),
    typings("render"),
  ],
} satisfies RuleData;
