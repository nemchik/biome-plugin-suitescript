// Not reported: each object has the name or the method of one of NetSuite's, and the file does
// not show it to be one. Most are parameters.
export const report = {
  columns: [{ fieldId: "total", formula: "price * quantity" }],
};
export const make = (table) => table.createColumn({ fieldId: "a", formula: "b" });
export const send = (https) => https.requestRestlet({ headers: { Authorization: "a" } });
export const get = (https) => https.get({ url: "http://a.example", headers: { Via: "a", a_b: "c" } });
export const key = (crypto) => crypto.createSecretKey({ guid: "a", secret: "b" });
export const all = (db) => db.runSuiteQLPaged({ query: "SELECT id FROM customer" });
export const find = (search) => search.create({ type: "SalesOrd" });
export const show = (o) => o.setTemplateById({ id: 1 });
