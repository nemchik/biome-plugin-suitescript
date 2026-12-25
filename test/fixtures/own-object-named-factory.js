/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/ui/serverWidget", "N/search", "./own"], main);

function main(serverWidget, search, own) {
  const onRequest = (context) => {
    // Not reported: the project's own objects.
    own.run().each((row) => context.response.writeLine({ output: row.name }));
    own.response.setHeader({ name: "Server", value: "a" });
    if (own.findSublistLineWithValue("a") > 0) return;
    for (let i = 1; i <= own.getLineCount(); i++) own.show({ line: i });
    own.addColumn({ id: "a", type: serverWidget.FieldType.SELECT, label: "A" });
    // Reported: NetSuite's.
    const list = serverWidget.createList({ title: "A" });
    list.addColumn({ id: "a", type: serverWidget.FieldType.SELECT, label: "A" });
    search.create({ type: "item" }).run().each((row) => context.response.writeLine({ output: row.id }));
  };
  return { onRequest };
}
