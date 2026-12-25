import { help, type RuleData, safe } from "../sources.ts";

export default {
  cases: [
    ["noRecordLoadForLookup.js", 2],
    ["noRecordLoadForLookup-columns.js", 4],
    ["noRecordLoadForLookup-refused.js", 0],
    ["noRecordLoadForLookup-transaction.js", 0],
    ["noRecordLoadForLookup-other-record.js", 6],
  ],
  description:
    "A `record.load` whose record is only read with `getValue`/`getText` should be `search.lookupFields`",
  details:
    "`search.lookupFields()` takes search columns, which are not always the record's field names, and one refused column loses the whole call. So a load that reads one of these fields is not reported (refusals verified on eleven transaction types, such as invoices, sales orders and purchase orders; for other transactions unverified, inferred from those):\n\n- On any record: `subtotal`, `taxamountoverride`, `discounttotal`, `orderstatus`, `currencyname`, `currencysymbol`, `discountitem`, `discountrate`, `couponcode`, `salesgroup`, `fob` and `linkedtrackingnumbers`. A lookup on a transaction refuses them. In Oracle's records reference only `discounttotal` is both a field and a search column of another record, the invoice group; that was not tested, so the rule stays quiet there too.\n- On a transaction, or when the rule cannot tell the record type: `promocode`, `taxrate`, `istaxable`, `balance` and `employee`, which a lookup on a transaction refuses, and `taxitem`, which it leaves empty on sales types such as an invoice (verified on sales orders, invoices, cash sales, credit memos and return authorizations). `promocode` was refused in the account tested, although the records reference lists it as a search column of a transaction ([C-057](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/contradictions.md#c-057)). Some other records have these search columns, such as a customer's `balance`, so a load of a record that is not a transaction is reported. Not every record with the field has the column: the records reference lists none for a vendor's `taxitem`, and has `istaxable` as a search column only of an item and `taxrate` only of a tax detail.\n\nA lookup on a transaction also refuses `createddate` (verified on the same types and on assembly builds). Look up `datecreated`, which has the same value (verified, but not compared on an item fulfillment): the message says so. A lookup gives `total` with the opposite sign on a credit memo and a return authorization (verified). So for any other field, check that a lookup gives its value before you change the code, and keep `record.load` when it does not.",
  preset: "recommended",
  sources: [
    safe("SAFE guide, pitfall 47"),
    help("search.lookupFields", "section_4345776651"),
  ],
  verifications: [
    "governance-lookup-fields",
    "governance-load-transaction",
    "lookup-fields-transaction-columns",
    "lookup-fields-transaction-types",
  ],
} satisfies RuleData;
