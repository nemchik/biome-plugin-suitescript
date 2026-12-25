// A library with no tags is SuiteScript by its define.
define(["N/ui/serverWidget", "./own"], (serverWidget, own) => {
  // Reported: the form may be an existing page's.
  const addFields = (context) => context.form.addField({ id: "foo", type: "text", label: "Foo" });
  const show = (context) => {
    // Not reported: createForm() visibly made the form.
    const page = { form: serverWidget.createForm({ title: "A" }) };
    page.form.addField({ id: "foo", type: "text", label: "Foo" });
    const form = serverWidget.createForm({ title: "A" });
    const other = { form };
    other.form.addButton({ id: "go", label: "Go" });
    own.form.addField({ id: "foo", type: "text", label: "Foo" }); // not reported: the project's own
    // Reported: the object may be another, or hold another form.
    let either = { form };
    if (context.form) either = context;
    either.form.addTab({ id: "tab", label: "Tab" });
    const given = { form: context.form };
    given.form.addButton({ id: "go", label: "Go" });
    return [page, other];
  };
  return { addFields, show };
});
