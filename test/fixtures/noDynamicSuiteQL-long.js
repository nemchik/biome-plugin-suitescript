/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Long queries joined only from strings and same-file const strings: nothing is reported.
define(["N/query"], (query) => {
  const TABLE = "transaction";
  const COLUMNS = "t.id, " + "t.tranid, " + "t.trandate, " + "t.entity, " + "t.status, " + "t.total";
  const onRequest = (context) => {
    query.runSuiteQL({
      query:
        "SELECT " +
        COLUMNS +
        " FROM " +
        TABLE +
        " t" +
        " INNER JOIN customer c ON c.id = t.entity" +
        " WHERE t.type = 'SalesOrd'" +
        " AND t.voided = 'F'" +
        " AND c.isinactive = 'F'" +
        " ORDER BY t.id",
    });
    query.runSuiteQL(
      "SELECT id" + ", tranid" + ", trandate" + ", entity" + ", status" + ", total" + " FROM transaction",
    );
    context.response.write({ output: "done" });
  };
  return { onRequest };
});
