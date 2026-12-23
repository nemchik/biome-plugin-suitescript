import { help, type RuleData, safe } from "../sources.ts";

export default {
  cases: [["noRecordLoadForLookup.js", 2]],
  description:
    "A `record.load` whose record is only read with `getValue`/`getText` should be `search.lookupFields`",
  details:
    "Check that a search has the field before you change the code. Oracle's [records reference](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-records-reference/SKILL.md) does not list `buildable`, `subtotal`, `taxamountoverride` or `shipzip` among the search columns of a transaction, so a lookup may not be able to read them. Some fields have another name in a search: a transaction's `createddate` is listed as `datecreated`. Keep `record.load` for a field a lookup cannot read. What `search.lookupFields()` does with these names is unverified.",
  preset: "recommended",
  sources: [
    safe("SAFE guide, pitfall 47"),
    help("search.lookupFields", "section_4345776651"),
  ],
  verifications: ["governance-lookup-fields"],
} satisfies RuleData;
