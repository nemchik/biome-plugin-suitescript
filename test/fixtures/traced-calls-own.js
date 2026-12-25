/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Not reported: the project's own modules, in a script that loads some of NetSuite's.
define(["./https", "./search", "./db", "./crypto", "N/query", "N/render"], (https, search, db, crypto, query, render) => {
  const onRequest = (context) => {
    https.get({ url: "http://a.example", headers: { Host: "a", a_b: "c" } });
    https.requestSuitelet({ headers: { Authorization: "a" } });
    search.create({ type: "SalesOrd" });
    db.runSuiteQLPaged({ query: "SELECT id FROM customer" }); // it may add the ORDER BY
    crypto.createSecretKey({ guid: "a", secret: "b" });
    db.create({ columns: [{ fieldId: "a", formula: "b" }] });
    db.setTemplateById({ id: 1 });
    render.transaction({ entityId: context.id }).setTemplateById({ id: 1 });
    query.load({ id: "a", extra: { columns: [{ fieldId: "a", formula: "b" }] } });
    const runSuiteQLPaged = (options) => query.runSuiteQLPaged({ ...options, pageSize: 50 });
    runSuiteQLPaged({ query: "SELECT id FROM customer" });
  };
  return { onRequest };
});
