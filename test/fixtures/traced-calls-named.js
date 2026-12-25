/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Reported: `define` is given its factory by name, and that gets the modules as an inline one does.
define(["N/https", "N/search", "N/query", "N/crypto", "N/render"], main);

function main(https, search, query, crypto, render) {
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
    customers.createColumn({ label: "A" }); // requireQueryOptions does not follow a named factory
    const renderer = render.create();
    renderer.setTemplateById({ id: 1 });
    render.create().setTemplateById({ id: "1" });
    context.response.write({ output: renderer.renderAsString() });
  };
  return { onRequest };
}

// Not reported: another function's parameters, whatever their names.
function other(https, search) {
  https.get({ url: "http://a.example", headers: { Host: "a", a_b: "c" } });
  search.create({ type: "SalesOrd" });
}
other();
