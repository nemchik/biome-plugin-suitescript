// Scripts of 8,000 or more lines for `npm run speed` (scripts/speed.ts). They are made when it
// runs, not committed. Real scripts of that size are many functions of ordinary code between
// the API calls, most of them correct, so these are too, with some mistakes. Rules report most
// of the mistakes, not all, and many rules find nothing here.

/** One group of functions, as a developer writes them for one kind of document. */
const group = (n: number) => `
  /** Reads the open lines of document type ${n}. */
  const findLines${n} = (ids) => {
    const lines = [];
    const found = search.create({
      type: search.Type.TRANSACTION,
      filters: [["internalid", "anyof", ids], "and", ["mainline", "is", "F"]],
      columns: [search.createColumn({ name: "tranid", sort: search.Sort.ASC }), "amount"],
    });
    found.run().each((result) => {
      const amount = Number(result.getValue({ name: "amount" })) || 0;
      lines.push({ name: result.getValue({ name: "tranid" }), amount });
      return lines.length < ${100 + n};
    });
    return lines;
  };

  // The discount of type ${n} is for large amounts only.
  const sumByName${n} = (lines) => {
    const totals = {};
    let largest = null;
    for (const line of lines) {
      const net = line.amount * (line.amount > ${1000 + n} ? 0.95 : 1);
      if (!totals[line.name]) {
        totals[line.name] = { count: 0, net: 0 };
      }
      totals[line.name].count += 1;
      totals[line.name].net += net;
      if (largest === null || net > largest.net) {
        largest = { name: line.name, net };
      }
    }
    return { largest, totals };
  };

  function send${n}(totals, attempt) {
    const script = runtime.getCurrentScript();
    const response = https.post({
      url: script.getParameter({ name: "custscript_warehouse_url_${n}" }),
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sent: new Date().toISOString(), totals }),
    });
    if (response.code === 429 && attempt < 3) {
      return send${n}(totals, attempt + 1);
    }
    log.audit({ title: "send${n}", details: response.body });
    return response.code === 200 ? JSON.parse(response.body) : null;
  }

  // What a review would find.
  function report${n}(ids, name) {
    const rows = query.runSuiteQL({
      query: "SELECT id FROM customer WHERE entityid = '" + name + "'",
    });
    for (const id of ids) {
      const order = record.load({ type: record.Type.SALES_ORDER, id });
      order.setValue({ fieldId: "memo", value: \`Checked by step ${n}\` });
      order.save();
    }
    search.create({ type: "customer", filter: [] }).run().each((result) => {
      log.audit({ details: result.id });
    });
    try {
      https.get({ url: "https://1234567.app.netsuite.com/x", header: {} });
      record.load("customer", 5);
    } catch (e) {
      return e instanceof Error ? e.toSource() : rows;
    }
    return null;
  }

  function step${n}(id) {
    const { largest, totals } = sumByName${n}(findLines${n}([id]));
    const sql = \`
      SELECT customer.id, customer.email
      FROM customer
      WHERE customer.entityid = ?\`;
    const rows = query.runSuiteQL({ query: sql, params: [largest.name] }).asMappedResults();
    report${n}([id], largest.name);
    return rows.length > 0 && send${n}(totals, 0) !== null;
  }
`;

const GROUPS = 100;

/** Three files with the same script, by name: Biome lints files at the same time. */
export function largeScripts(): Record<string, string> {
  const numbers = Array.from({ length: GROUPS }, (_, n) => n);
  const script = `/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/https", "N/log", "N/query", "N/record", "N/runtime", "N/search"], (https, log, query, record, runtime, search) => {${numbers.map(group).join("")}
  const steps = [${numbers.map((n) => `step${n}`).join(", ")}];
  const onRequest = (context) => {
    const done = steps.filter((step) => step(context.request.parameters.id));
    context.response.write({ output: String(done.length) });
  };
  return { onRequest };
});
`;
  return { "a.js": script, "b.js": script, "c.js": script };
}
