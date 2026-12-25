/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/ui/serverWidget", "./own", "./widgets"], (serverWidget, own, widgets) => {
  const addName = (options) => options.form.addField({ id: "name", type: "text", label: "Name" });
  const onRequest = (context) => {
    // Not reported: a page of its own accepts the id.
    const page = { form: serverWidget.createForm({ title: "A" }) };
    page.form.addField({ id: "name", type: "text", label: "Name" });
    addName(page);
    // Not reported: the project's own objects.
    own.run().each((row) => {
      context.response.writeLine({ output: row.name });
    });
    const grid = new widgets.Grid();
    grid.run().each((row) => context.response.writeLine({ output: row.name }));
    grid.addColumn({ id: "a", type: serverWidget.FieldType.SELECT, label: "A" });
    own.addField({ type: widgets.FieldType.DATETIME });
    page.form.addField({ id: "when", type: own.FieldType.DATETIME, label: "When" });
    own.response.setHeader({ name: "Server", value: "a" });
    if (own.findSublistLineWithValue("a") > 0) return;
    for (let i = 1; i <= own.getLineCount(); i++) own.show({ line: i });
    const table = { getLineCount: () => 3, show: (o) => o.line };
    const count = table.getLineCount();
    for (let i = 1; i <= count; i++) table.show({ line: i });
    context.response.writePage({ pageObject: page.form });
  };
  return { onRequest };
});
