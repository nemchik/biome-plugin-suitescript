/**
 * @NApiVersion 2.1
 */
// Reported: SuiteScript by its tag, of no known script type, on a form that a script gives it.
export const addFields = (context) => context.form.addField({ id: "foo", type: "text", label: "Foo" });
export const addOk = (context) => context.form.addField({ id: "custpage_foo", type: "text", label: "Foo" });
