/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
define([], () => {
  const pageInit = (context) => {
    const name = context.currentRecord.getValue({ fieldId: "entityid" });
    document
      .getElementById("panel")
      .querySelector("iframe")
      .contentDocument.write(name);
    document
      .getElementById("panel")
      .querySelector("iframe")
      .contentDocument.write("<p>Done</p>");
    // Not the page's document: a stream, for example.
    context
      .getPanel("panel")
      .getOutput("text")
      .write(name);
  };
  return { pageInit };
});
