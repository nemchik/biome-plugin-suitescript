/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define(["N/ui/serverWidget", "./own"], (serverWidget, own) => {
  // Reported: a helper gets the form of the record's page, in the context or in an object.
  const addNote = (context) => context.form.addField({ id: "note", type: "text", label: "Note" });
  const addButton = (options) => options.form.addButton({ id: "go", label: "Go" });
  const beforeLoad = (context) => {
    addNote(context);
    addButton({ form: context.form, type: context.type });
    own.form.addField({ id: "a", type: "text", label: "A" }); // not reported: the project's own
    const form = serverWidget.createForm({ title: "A" });
    form.addField({ id: "a", type: "text", label: "A" }); // not reported
  };
  return { beforeLoad };
});
