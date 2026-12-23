/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/record", "N/search"], (record, search) => {
  // Reported: the loaded record is only read through getValue and getText.
  const readOnly = (customerId) => {
    const customer = record.load({ id: customerId, type: "customer" });
    const name = customer.getValue({ fieldId: "companyname" });
    const terms = customer.getText({ fieldId: "terms" });
    return { name, terms };
  };

  // Reported: a read straight off the load call.
  const chained = (customerId) =>
    record.load({ id: customerId, type: "customer" }).getValue("email");

  // Not reported: a sublist read needs the record.
  const withSublist = (orderId) => {
    const order = record.load({ id: orderId, type: "salesorder" });
    const lines = order.getLineCount({ sublistId: "item" });
    return { lines, total: order.getValue({ fieldId: "total" }) };
  };

  // Not reported: the record is saved after a change.
  const changed = (customerId) => {
    const customer = record.load({ id: customerId, type: "customer" });
    customer.setValue({ fieldId: "comments", value: "x" });
    return customer.save();
  };

  // Not reported: the record leaves the function.
  const returned = (customerId) =>
    record.load({ id: customerId, type: "customer" });

  // Not reported: the record is passed to another function.
  const passed = (customerId, use) => {
    const customer = record.load({ id: customerId, type: "customer" });
    use(customer);
    return customer.getValue({ fieldId: "email" });
  };

  // Not reported: the variable is reassigned.
  const reassigned = (customerId, other) => {
    let customer = record.load({ id: customerId, type: "customer" });
    customer = other;
    return customer.getValue({ fieldId: "email" });
  };

  // Not reported: never read.
  const unused = (customerId) => {
    record.load({ id: customerId, type: "customer" });
  };

  // Not reported: already a lookup.
  const lookup = (customerId) =>
    search.lookupFields({ columns: ["email"], id: customerId, type: "customer" });

  // Not reported: a local object named record is not N/record.
  const local = (store, customerId) => {
    const record = store;
    const customer = record.load({ id: customerId });
    return customer.getValue({ fieldId: "email" });
  };

  const onRequest = (context) => {
    context.response.write(
      JSON.stringify([
        readOnly,
        chained,
        withSublist,
        changed,
        returned,
        passed,
        reassigned,
        unused,
        lookup,
        local,
      ]),
    );
  };

  return { onRequest };
});
