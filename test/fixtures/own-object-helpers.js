/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/ui/serverWidget", "N/search", "./own"], (serverWidget, search, own) => {
  const { FieldType } = serverWidget;
  const byItem = () => search.create({ type: "item" });
  // Reported: helpers get one of NetSuite's objects from the script's own code.
  const addColumns = (list) => {
    list.addColumn({ id: "a", type: serverWidget.FieldType.SELECT, label: "A" });
    list.addColumn({ id: "b", type: FieldType.RADIO, label: "B" });
  };
  const setSecurityHeaders = (response) => {
    response.setHeader({ name: "Strict-Transport-Security", value: "max-age=31536000" });
  };
  const show = (results, ids) => {
    results.run().each((row) => {
      ids.push(row.id);
    });
  };
  const readLines = (rec) => {
    if (rec.findSublistLineWithValue({ sublistId: "item", fieldId: "item", value: 1 }) > 0) return;
    for (let i = 1; i <= rec.getLineCount({ sublistId: "item" }); i++) {
      rec.getSublistValue({ sublistId: "item", fieldId: "item", line: i });
    }
  };
  const onRequest = (context) => {
    const ids = [];
    // Reported: what a function returns may be a search too.
    byItem().run().each((row) => {
      ids.push(row.id);
    });
    own.orders().run().each((row) => ids.push(row.id));
    // Reported: the variable may hold something other than the project's module.
    let results = own;
    if (context.request.parameters.all) results = byItem();
    results.run().each((row) => ids.push(row.id));
    show(byItem(), ids);
    setSecurityHeaders(context.response);
    addColumns(serverWidget.createList({ title: "A" }));
    readLines(context.record);
  };
  return { onRequest };
});
