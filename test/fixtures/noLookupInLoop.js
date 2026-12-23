/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 */
// Every line marked "reported" runs a lookup again on each pass.
define(["N/record", "N/search", "N/query", "./lib/search"], (rec, s, q, search) => {
  const lookup = (id) => s.lookupFields({ type: "customer", id, columns: ["email"] });
  const execute = async (ids, rows) => {
    for (const id of ids) {
      s.lookupFields({ type: "customer", id, columns: ["email"] }); // reported
      rec.load({ type: "customer", id }); // reported
      await s.lookupFields.promise({ type: "customer", id, columns: ["email"] }); // reported
      s.createColumn({ name: "email" });
      search.create({ type: "customer" }); // the project's own module
      lookup(id); // not seen: the lookup is in a function declared outside the loop
    }
    for (let i = 0; i < ids.length; i++) q.runSuiteQL({ query: "SELECT 1" }); // reported
    for (const i in ids) q.runSuiteQLPaged({ query: "SELECT 1", pageSize: i }); // reported
    for (; s.load({ id: ids.pop() }); ); // reported: the condition
    while (s.load({ id: ids.pop() })) ids.pop(); // reported: the condition
    do rec.load({ type: "customer", id: ids.pop() }); while (ids.length); // reported
    ids.forEach((id) => rec.load({ type: "customer", id })); // reported
    ids.forEach(function (id) {
      rec.load({ type: "customer", id }); // reported
    }.bind(this));
    await Promise.all(ids.map(async (id) => rec.load.promise({ type: "customer", id }))); // reported
    rows.run().each((row) => {
      const load = () => rec.load({ type: "customer", id: row.id }); // reported: nested function
      load();
      return true;
    });
    // Reported: in the header of the inner loop, but inside the outer one.
    for (const id of ids) for (const row of s.create({ type: "customer", id }).run()) rows.push(row);
  };
  return { execute };
});
