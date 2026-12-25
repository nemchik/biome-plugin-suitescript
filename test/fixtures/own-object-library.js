/**
 * @NApiVersion 2.1
 */
// Reported: a library with no N/ import and no script type is SuiteScript by its tag.
export const secure = (response) => response.setHeader({ name: "Server", value: "a" });
export const show = (results, ids) => {
  results.run().each((row) => {
    ids.push(row.id);
  });
};
