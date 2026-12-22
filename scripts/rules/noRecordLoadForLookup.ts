import { help, type RuleData, safe } from "../sources.ts";

export default {
  cases: [["noRecordLoadForLookup.js", 2]],
  description:
    "A `record.load` whose record is only read with `getValue`/`getText` should be `search.lookupFields`",
  preset: "recommended",
  sources: [
    safe("SAFE guide, pitfall 47"),
    help("search.lookupFields", "section_4345776651"),
  ],
  verifications: ["governance-lookup-fields"],
} satisfies RuleData;
