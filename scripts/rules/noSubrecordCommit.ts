import { type RuleData, typings, upgrade } from "../sources.ts";

export default {
  cases: [["noSubrecordCommit.js", 2]],
  description:
    "No `.commit()` or `.cancel()` on a subrecord of a standard-mode record: it has neither, so the call throws (verified)",
  details: "A dynamic-mode subrecord has both.",
  preset: "recommended",
  sources: [
    upgrade("upgrade skill", "references/breaking-changes.md"),
    typings("record"),
  ],
  verifications: ["suitescript-1-methods"],
} satisfies RuleData;
