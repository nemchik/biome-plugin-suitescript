// noRecordLoadForLookup: fields a lookup refuses on a transaction and that are no search
// column of the other record (#363). Nothing is reported, whatever the record type.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/record", "N/search"], (record, search) => {
  const read = (id, rec) => [
    record.load({ id, type: record.Type.SALES_ORDER }).getValue({ fieldId: "discounttotal" }),
    record.load({ id, type: record.Type.SALES_ORDER }).getValue({ fieldId: "orderstatus" }),
    record.load({ id, type: record.Type.SALES_ORDER }).getValue({ fieldId: "currencyname" }),
    record.load({ id, type: record.Type.SALES_ORDER }).getValue({ fieldId: "currencysymbol" }),
    record.load({ id, type: record.Type.SALES_ORDER }).getValue({ fieldId: "discountitem" }),
    record.load({ id, type: record.Type.SALES_ORDER }).getValue({ fieldId: "discountrate" }),
    record.load({ id, type: record.Type.SALES_ORDER }).getValue({ fieldId: "couponcode" }),
    record.load({ id, type: record.Type.SALES_ORDER }).getValue({ fieldId: "salesgroup" }),
    record.load({ id, type: record.Type.SALES_ORDER }).getValue({ fieldId: "fob" }),
    record.load({ id, type: record.Type.SALES_ORDER }).getValue({ fieldId: "linkedtrackingnumbers" }),
    record.load({ id, type: "customer" }).getValue({ fieldId: "salesgroup" }),
    record.load({ id, type: rec.type }).getValue({ fieldId: "fob" }),
  ];
  return { onRequest: ({ request, response }) => response.write(String(read(request.parameters.id, request))) };
});
