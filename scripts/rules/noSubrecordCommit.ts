import { type RuleData, typings, upgrade } from "../sources.ts";

export default {
  cases: [["noSubrecordCommit.js", 2]],
  description:
    "No `.commit()` or `.cancel()` on a subrecord of a standard-mode record: it has neither, so the call throws (verified)",
  details:
    "A dynamic-mode subrecord has both, so the rule leaves it alone. On a contact's address `commit()` made no difference there: the address was saved with and without it, but a new line only after `commitLine()` on the record (verified; other record types and subrecords were not tested).",
  preset: "recommended",
  sources: [
    upgrade("upgrade skill", "references/breaking-changes.md"),
    typings("record"),
  ],
  verifications: ["suitescript-1-methods", "address-subrecord-commit"],
} satisfies RuleData;
