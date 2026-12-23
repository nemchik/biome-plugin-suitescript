import { type RuleData, upgrade } from "../sources.ts";

export default {
  cases: [["noMixedRecordMode.js", 5]],
  description:
    "No dynamic-mode line call (`selectNewLine`, `commitLine`, ...) on a standard-mode record, nor `setSublistValue` on a dynamic-mode one",
  details: "They are not functions there (verified).",
  preset: "recommended",
  sources: [upgrade("upgrade skill", "references/breaking-changes.md")],
  verifications: ["record-mode-mismatch"],
} satisfies RuleData;
