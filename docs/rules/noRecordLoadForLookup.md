<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noRecordLoadForLookup`

A `record.load` whose record is only read with `getValue`/`getText` should be `search.lookupFields`.

- **Severity:** warn
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
const customer = record.load({ id: customerId, type: "customer" });
```

Reported as warning: This record is loaded only to read body fields; search.lookupFields() reads them for less governance. (`noRecordLoadForLookup.js`, line 8).

## Details

`search.lookupFields()` takes search columns, which are not always the record's field names, and one refused column loses the whole call. So a load that reads one of these fields is not reported (refusals verified on eleven transaction types, such as invoices, sales orders and purchase orders; for other transactions unverified, inferred from those):

- On any record: `subtotal`, `taxamountoverride`, `discounttotal`, `orderstatus`, `currencyname`, `currencysymbol`, `discountitem`, `discountrate`, `couponcode`, `salesgroup`, `fob` and `linkedtrackingnumbers`. A lookup on a transaction refuses them. In Oracle's records reference only `discounttotal` is both a field and a search column of another record, the invoice group; that was not tested, so the rule stays quiet there too.
- On a transaction, or when the rule cannot tell the record type: `promocode`, `taxrate`, `istaxable`, `balance` and `employee`, which a lookup on a transaction refuses, and `taxitem`, which it leaves empty on sales types such as an invoice (verified on sales orders, invoices, cash sales, credit memos and return authorizations). `promocode` was refused in the account tested, although the records reference lists it as a search column of a transaction ([C-057](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/contradictions.md#c-057)). Some other records have these search columns, such as a customer's `balance`, so a load of a record that is not a transaction is reported. Not every record with the field has the column: the records reference lists none for a vendor's `taxitem`, and has `istaxable` as a search column only of an item and `taxrate` only of a tax detail.

A lookup on a transaction also refuses `createddate` (verified on the same types and on assembly builds). Look up `datecreated`, which has the same value (verified, but not compared on an item fulfillment): the message says so. A lookup gives `total` with the opposite sign on a credit memo and a return authorization (verified). So for any other field, check that a lookup gives its value before you change the code, and keep `record.load` when it does not.

## Rule source

- Tier 1: [SAFE guide, pitfall 47](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-sdf-safe-guide/SKILL.md)
- Tier 3: [Oracle help: search.lookupFields](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4345776651.html)
- Verified: [governance-lookup-fields](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/governance-lookup-fields.md)
- Verified: [governance-load-transaction](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/governance-load-transaction.md)
- Verified: [lookup-fields-transaction-columns](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/lookup-fields-transaction-columns.md)
- Verified: [lookup-fields-transaction-types](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/lookup-fields-transaction-types.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noRecordLoadForLookup"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
