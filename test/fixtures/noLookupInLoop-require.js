/** @NApiVersion 2.1 */
// Modules a require loads under another name.
define(["require"], (require) => {
  const direct = (ids) => {
    const s = require("N/search");
    for (const id of ids) s.lookupFields({ type: "customer", id, columns: ["email"] }); // reported
  };
  const lazy = (ids, fail) => {
    require(["N/log", "N/record"], (log, rec) => {
      ids.forEach((id) => rec.load({ type: "customer", id })); // reported
      ids.forEach((id) => log.load(id));
    }, fail);
    require(["N/query"], (q) => {
      while (ids.pop()) q.runSuiteQL({ query: "SELECT 1" }); // reported
    });
  };
  const own = (ids, load) => {
    const s = load("N/search");
    for (const id of ids) s.lookupFields({ id });
  };
  return { direct, lazy, own };
});
