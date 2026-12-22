import { owasp, type RuleData, typings } from "../sources.ts";

export default {
  cases: [["noHardcodedInternalIds.js", 7]],
  description:
    "No numeric internal id passed to `search.load`, `record.load`, `file.load`, `render.mergeEmail` or `setTemplateById`: use a script parameter or a script id",
  preset: "recommended",
  sources: [
    owasp(
      "OWASP skill, environment-specific values",
      "references/05-security-misconfiguration.md",
    ),
    typings("render"),
  ],
} satisfies RuleData;
