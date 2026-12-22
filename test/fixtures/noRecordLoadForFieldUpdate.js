/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 */
define(["N/record"], (record) => {
  // Reported: load, body-field setValue, save.
  const update = (customerId) => {
    const customer = record.load({ id: customerId, type: "customer" });
    customer.setValue({ fieldId: "comments", value: "Updated" });
    customer.setValue({ fieldId: "phone", value: "555-0100" });
    return customer.save();
  };

  // Not reported: a sublist change needs the record.
  const withSublist = (orderId) => {
    const order = record.load({ id: orderId, type: "salesorder" });
    order.setValue({ fieldId: "memo", value: "x" });
    order.setSublistValue({
      fieldId: "quantity",
      line: 0,
      sublistId: "item",
      value: 2,
    });
    order.save();
  };

  // Not reported: a read decides the new value.
  const readFirst = (customerId) => {
    const customer = record.load({ id: customerId, type: "customer" });
    const old = customer.getValue({ fieldId: "comments" });
    customer.setValue({ fieldId: "comments", value: `${old} more` });
    customer.save();
  };

  // Not reported: setText has no submitFields form.
  const byText = (customerId) => {
    const customer = record.load({ id: customerId, type: "customer" });
    customer.setText({ fieldId: "terms", text: "Net 30" });
    customer.save();
  };

  // Not reported: never saved.
  const unsaved = (customerId) => {
    const customer = record.load({ id: customerId, type: "customer" });
    customer.setValue({ fieldId: "comments", value: "x" });
  };

  // Not reported: already submitFields.
  const submitted = (customerId) =>
    record.submitFields({
      id: customerId,
      type: "customer",
      values: { comments: "x" },
    });

  const execute = () => {
    for (const run of [
      update,
      withSublist,
      readFirst,
      byText,
      unsaved,
      submitted,
    ]) {
      run();
    }
  };

  return { execute };
});
