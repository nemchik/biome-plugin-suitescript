/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 */
define(["N/query"], (query) => {
  const UNORDERED = "SELECT id FROM customer";
  const ORDERED = "SELECT id FROM customer ORDER BY id";
  const execute = () => {
    // Reported: the constant query has no ORDER BY.
    query.runSuiteQLPaged({ query: UNORDERED, pageSize: 100 });
    // Not reported.
    query.runSuiteQLPaged({ query: ORDERED, pageSize: 100 });
    // Not reported: a `let` can hold another query by the time it runs.
    let built = "SELECT id FROM customer";
    built += " ORDER BY id";
    query.runSuiteQLPaged({ query: built, pageSize: 100 });
  };
  return { execute };
});
