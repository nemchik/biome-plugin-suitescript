/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Reported: each call is on a module, or on an object the file gets from one.
define(["N/https", "N/search", "N/query", "N/crypto", "N/render"], (https, search, query, crypto, render) => {
  const { runSuiteQLPaged } = query;
  const onRequest = (context) => {
    https.get({ url: "http://a.example", headers: { Host: "a", a_b: "c" } });
    https.requestSuitelet.promise({ headers: { Authorization: "a" } });
    search.create({ type: "SalesOrd" });
    search.create.promise({ type: "SalesOrd" });
    crypto.createSecretKey({ guid: "a", secret: "b" });
    https.createSecretKey({ guid: "a", secret: "b" });
    query.runSuiteQLPaged({ query: "SELECT id FROM customer" });
    query.runSuiteQLPaged.promise({ query: "SELECT id FROM customer" });
    runSuiteQLPaged({ query: "SELECT id FROM customer" });
    const customers = query.create({ type: "customer", columns: [{ fieldId: "a", formula: "b" }] });
    customers.createColumn({ fieldId: "a", formula: "b" });
    customers.autoJoin({ fieldId: "a" }).createColumn({ fieldId: "a", formula: "b" });
    const renderer = render.create();
    renderer.setTemplateById({ id: 1 });
    render.create().setTemplateById({ id: "1" });
    context.response.write({ output: renderer.renderAsString() });
  };
  return { onRequest };
});
