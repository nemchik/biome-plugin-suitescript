/**
 * @NScriptType
 */
// Reported: an @NScriptType tag says SuiteScript, even with no value.
export const addName = (context) => context.form.addField({ id: "name", type: "text", label: "Name" });
export const secure = (response) => response.setHeader({ name: "Server", value: "a" });
export const show = (results, ids) => {
  results.run().each((row) => {
    ids.push(row.id);
  });
};
