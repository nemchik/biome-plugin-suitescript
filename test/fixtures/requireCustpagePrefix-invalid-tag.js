/**
 * @NScriptType NotAScriptType
 */
// Reported: any @NScriptType tag says SuiteScript, and an invalid one leaves the type unknown.
export const addFields = (context) => context.form.addField({ id: "foo", type: "text", label: "Foo" });
