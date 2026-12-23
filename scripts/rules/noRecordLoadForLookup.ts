import { help, type RuleData, safe } from "../sources.ts";

export default {
  cases: [
    ["noRecordLoadForLookup.js", 2],
    ["noRecordLoadForLookup-columns.js", 4],
  ],
  description:
    "A `record.load` whose record is only read with `getValue`/`getText` should be `search.lookupFields`",
  details:
    "`search.lookupFields()` takes search columns, which are not always the record's field names, and one refused column loses the whole call. On a transaction it refuses `subtotal`, `taxamountoverride` and `createddate` (verified on assembly builds and eleven other types, such as invoices, sales orders and purchase orders). A load that reads one of the first two is not reported. For `createddate`, look up `datecreated`, which has the same value: the message says so. A lookup also refuses `discounttotal`, `orderstatus`, `taxrate`, `fob` and more, gives `total` with the opposite sign on a credit memo and a return authorization, and leaves `taxitem` empty on sales types such as an invoice (verified). So for any other field, check that a lookup gives its value before you change the code, and keep `record.load` when it does not.",
  preset: "recommended",
  sources: [
    safe("SAFE guide, pitfall 47"),
    help("search.lookupFields", "section_4345776651"),
  ],
  verifications: [
    "governance-lookup-fields",
    "lookup-fields-transaction-columns",
    "lookup-fields-transaction-types",
  ],
} satisfies RuleData;
