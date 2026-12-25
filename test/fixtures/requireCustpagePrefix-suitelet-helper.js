/**
 * @NApiVersion 2.1
 */
// Not reported: the define beside the helper is a Suitelet's, though no tag says so.
function addFields(page) {
  page.form.addField({ id: "foo", type: "text", label: "Foo" });
}
define(["N/ui/serverWidget"], (serverWidget) => ({
  onRequest: (context) => {
    const page = { form: serverWidget.createForm({ title: "A" }) };
    addFields(page);
    context.response.writePage({ pageObject: page.form });
  },
}));
