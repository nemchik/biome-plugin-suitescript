import { owasp, type RuleData, typings } from "../sources.ts";

export default {
  cases: [
    ["noHardcodedInternalIds.js", 7],
    ["traced-calls.js", 2],
    ["traced-calls-named.js", 2],
    ["traced-calls-untraced.js", 0],
    ["traced-calls-own.js", 0],
    ["matrix-mixed-import.ts", 2],
    ["matrix-reassigned-names.js", 1],
    ["matrix-reassigned-parameters.js", 1],
  ],
  description:
    "No numeric internal id passed to `search.load`, `record.load`, `file.load` and others; use a script parameter or a script id",
  details:
    "The other calls are `render.mergeEmail` and the `setTemplateById` of a renderer that `render.create()` gives in the same file.",
  preset: "recommended",
  sources: [
    owasp(
      "OWASP skill, environment-specific values",
      "references/05-security-misconfiguration.md",
    ),
    typings("render"),
  ],
} satisfies RuleData;
