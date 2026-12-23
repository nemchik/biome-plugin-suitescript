// noRecordLoadForLookup: the same fields as in noRecordLoadForLookup-transaction.js on a
// record that is not a transaction (#363). Every load is reported.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/record", "N/search"], (record, search) => {
  const read = (id, rec) => [
    record.load({ id, type: record.Type.PARTNER }).getValue({ fieldId: "promocode" }),
    record.load({ id, type: "taxdetail" }).getValue({ fieldId: "taxrate" }),
    record.load({ id, type: record.Type.INVENTORY_ITEM }).getValue({ fieldId: "istaxable" }),
    record.load({ id, type: record.Type.CUSTOMER }).getValue({ fieldId: "balance" }),
    record.load({ id, type: "employeechangerequest" }).getValue({ fieldId: "employee" }),
    record.load({ id, type: search.Type.LEAD }).getValue({ fieldId: "taxitem" }),
  ];
  return { onRequest: ({ request, response }) => response.write(String(read(request.parameters.id, request))) };
});
