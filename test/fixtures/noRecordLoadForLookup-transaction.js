// noRecordLoadForLookup: fields a lookup refuses or leaves empty on a transaction, and
// reads on other records (#363). Nothing is reported: each type is a transaction, or not
// known here.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/record", "N/search"], (record, search) => {
  const read = (id, rec) => [
    record.load({ id, type: record.Type.INVOICE }).getValue({ fieldId: "promocode" }),
    record.load({ id, type: record.Type.INVOICE }).getValue({ fieldId: "taxrate" }),
    record.load({ id, type: record.Type.INVOICE }).getValue({ fieldId: "istaxable" }),
    record.load({ id, type: record.Type.INVOICE }).getValue({ fieldId: "balance" }),
    record.load({ id, type: record.Type.INVOICE }).getValue({ fieldId: "employee" }),
    record.load({ id, type: record.Type.INVOICE }).getValue({ fieldId: "taxitem" }),
    record.load({ id, type: "vendorbill" }).getValue({ fieldId: "balance" }),
    record.load({ id, type: search.Type.PURCHASE_ORDER }).getValue({ fieldId: "employee" }),
    record.load({ id, type: "customsale_quote" }).getValue({ fieldId: "promocode" }),
    record.load({ id, type: "customsale101" }).getValue({ fieldId: "promocode" }),
    record.load({ id, type: "custompurchase101" }).getValue({ fieldId: "employee" }),
    record.load({ id, type: record.Type.INVENTORY_WORKSHEET }).getValue({ fieldId: "employee" }),
    record.load({ id, type: rec.type }).getValue({ fieldId: "balance" }),
  ];
  return { onRequest: ({ request, response }) => response.write(String(read(request.parameters.id, request))) };
});
