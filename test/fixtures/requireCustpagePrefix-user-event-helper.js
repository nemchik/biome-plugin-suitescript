// Reported: the entry points of the define give the script type of a helper beside it.
function addFields(context) {
  context.form.addField({ id: "foo", type: "text", label: "Foo" });
}
define([], () => ({ beforeLoad: (context) => addFields(context) }));
