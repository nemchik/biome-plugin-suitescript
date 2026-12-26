/** @NApiVersion 2.1 */
// createColumn() works while define() runs, whatever N/search is called.
define(["N/search", "N/runtime", "./columns"], (s, runtime, search) => {
  const COLUMNS = [s.createColumn({ name: "entityid" }), s.createColumn({ name: "email" })];
  const own = search.createColumn({ name: "entityid" }); // the project's own module
  const lazy = COLUMNS.length ? s.createColumn({ name: "phone" }) : null;
  // Reported: other calls on the same module, and on another one.
  const filter = s.createFilter({ name: "email", operator: "isnotempty" });
  const script = runtime.getCurrentScript();
  return { COLUMNS, own, lazy, filter, script };
});
