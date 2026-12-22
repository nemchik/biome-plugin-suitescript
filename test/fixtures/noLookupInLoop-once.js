/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 */
// Each lookup runs once: before the loop, or in the part of its header that runs once.
define(["N/record", "N/search", "N/query"], (record, search, query) => {
  const execute = (total, handler) => {
    for (const row of query.runSuiteQL({ query: "SELECT 1" }).asMappedResults()) total(row);
    for (const key in search.lookupFields({ type: "customer", id: 1, columns: ["email"] })) total(key);
    for (let i = 0, r = record.load({ type: "customer", id: 1 }); i < r.id; i++) total(i);
    search.create({ type: "customer" }).run().each((row) => total(row));
    [1, 2].forEach(handler(record.load({ type: "customer", id: 1 })));
    [1, 2].map(total, search.load({ id: 1 }));
  };
  return { execute };
});
