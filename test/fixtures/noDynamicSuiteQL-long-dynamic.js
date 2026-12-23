/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Long queries with one value that can change at run time, first, last or in a const:
// each is reported.
define(["N/query"], (query) => {
  const onRequest = (context) => {
    const { columns, id } = context.request.parameters;
    const WHERE = " WHERE t.type = 'SalesOrd'" + " AND t.voided = 'F'" + " AND t.id = " + id;
    query.runSuiteQL({
      query:
        "SELECT t.id" + ", t.tranid" + ", t.entity" + ", t.status" + ", t.total" + " FROM transaction t" + " WHERE t.id = " + id,
    });
    query.runSuiteQL({
      query:
        "SELECT " + columns + ", t.tranid" + ", t.entity" + ", t.status" + ", t.total" + ", t.trandate" + " FROM transaction t",
    });
    query.runSuiteQL({
      query: "SELECT t.id" + ", t.tranid" + ", t.entity" + ", t.status" + ", t.total" + " FROM transaction t" + WHERE,
    });
  };
  return { onRequest };
});
