/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/record"], (record) => {
  const FIELD = "subtotal";
  const load = (id) => record.load({ id, type: record.Type.INVOICE });

  // Not reported: a lookup refuses subtotal, in every way to name the field.
  const subtotal = (id) => {
    const invoice = record.load({ id, type: record.Type.INVOICE });
    return invoice.getValue({ fieldId: "subtotal" });
  };
  const chained = (id) =>
    record.load({ id, type: "invoice" }).getValue("subtotal");
  const text = (id) =>
    record.load({ id, type: "invoice" }).getText({ fieldId: "subtotal" });
  const constant = (id) =>
    record.load({ id, type: "invoice" }).getValue({ fieldId: FIELD });

  // Not reported: one refused field needs the load, whatever else is read.
  const mixed = (id) => {
    const invoice = record.load({ id, type: "invoice" });
    return {
      created: invoice.getValue({ fieldId: "createddate" }),
      number: invoice.getValue({ fieldId: "tranid" }),
      tax: invoice.getValue({ fieldId: "taxamountoverride" }),
    };
  };

  // Reported, with the name a search has for createddate.
  const created = (id) => {
    const invoice = record.load({ id, type: "invoice" });
    return {
      created: invoice.getValue({ fieldId: "createddate" }),
      number: invoice.getValue({ fieldId: "tranid" }),
    };
  };
  const createdChained = (id) =>
    record.load({ id, type: "assemblybuild" }).getValue("createddate");

  // Reported as any other field: a lookup reads these, or the name is not known.
  const zip = (id) =>
    record.load({ id, type: "invoice" }).getValue({ fieldId: "shipzip" });
  const variable = (id, fieldId) =>
    record.load({ id, type: "invoice" }).getValue({ fieldId });

  return {
    onRequest: ({ response }) =>
      response.write(
        JSON.stringify([
          load,
          subtotal,
          chained,
          text,
          constant,
          mixed,
          created,
          createdChained,
          zip,
          variable,
        ]),
      ),
  };
});
