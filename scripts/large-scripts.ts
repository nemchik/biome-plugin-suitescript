// Scripts of 8,000 or more lines for `npm run speed` (scripts/speed.ts). They are made when it
// runs, not committed. Real scripts of that size are many functions of ordinary code between
// the API calls, most of them correct, so these are too, with some mistakes that rules report.

const MODULES = {
  error: "N/error",
  format: "N/format",
  https: "N/https",
  log: "N/log",
  query: "N/query",
  record: "N/record",
  runtime: "N/runtime",
  search: "N/search",
};

/** One group of functions, as a developer writes them for one kind of document. */
const group = (n: number) => `
  /**
   * Reads the open lines of document type ${n}.
   *
   * @param {number[]} ids the internal ids to look for
   * @returns {{ id: string, name: string, amount: number }[]}
   */
  const findLines${n} = (ids) => {
    const lines = [];
    if (!ids || ids.length === 0) {
      return lines;
    }
    const found = search.create({
      type: search.Type.TRANSACTION,
      filters: [["internalid", "anyof", ids], "and", ["mainline", "is", "F"]],
      columns: [
        search.createColumn({ name: "tranid", sort: search.Sort.ASC }),
        search.createColumn({ name: "amount" }),
        "entity",
      ],
    });
    found.run().each((result) => {
      lines.push({
        id: result.id,
        name: result.getValue({ name: "tranid" }),
        amount: Number(result.getValue({ name: "amount" })) || 0,
      });
      return lines.length < ${100 + n};
    });
    return lines;
  };

  /** Adds up the lines by name, with the discount of type ${n}. */
  const sumByName${n} = (lines) => {
    const totals = {};
    let largest = null;
    for (const line of lines) {
      const discount = line.amount > ${1000 + n} ? 0.05 : 0;
      const net = line.amount * (1 - discount);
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

  // Lines without an item are descriptions, so they are copied as they are.
  function copyLines${n}(source, target, sublistId) {
    const count = source.getLineCount({ sublistId });
    for (let line = 0; line < count; line++) {
      const item = source.getSublistValue({ sublistId, fieldId: "item", line });
      const quantity = source.getSublistValue({
        sublistId,
        fieldId: "quantity",
        line,
      });
      target.selectNewLine({ sublistId });
      if (item) {
        target.setCurrentSublistValue({ sublistId, fieldId: "item", value: item });
        target.setCurrentSublistValue({
          sublistId,
          fieldId: "quantity",
          value: Math.max(quantity, 1),
        });
      } else {
        log.debug("no item on line " + line);
      }
      target.commitLine({ sublistId });
    }
    return count;
  }

  const updateOrder${n} = (id, values) => {
    try {
      const order = record.load({
        type: record.Type.SALES_ORDER,
        id,
        isDynamic: true,
      });
      Object.keys(values).forEach((fieldId) => {
        const before = order.getValue({ fieldId });
        if (before !== values[fieldId]) {
          order.setValue({ fieldId, value: values[fieldId] });
        }
      });
      order.setValue({ fieldId: "memo", value: \`Updated by step ${n}\` });
      return order.save({ ignoreMandatoryFields: true });
    } catch (e) {
      log.error({ title: "updateOrder${n}", details: e });
      if (e.name === "RCRD_HAS_BEEN_CHANGED") {
        return null;
      }
      throw error.create({
        name: "UPDATE_FAILED_${n}",
        message: "Order " + id + " was not updated: " + e.message,
      });
    }
  };

  const customersOf${n} = (subsidiary, from) => {
    const sql = \`
      SELECT customer.id, customer.entityid, customer.email
      FROM customer
      WHERE customer.subsidiary = ?
        AND customer.datecreated > TO_DATE(?, 'YYYY-MM-DD')
      ORDER BY customer.id\`;
    const rows = query
      .runSuiteQL({ query: sql, params: [subsidiary, from] })
      .asMappedResults();
    return rows
      .filter((row) => row.email && row.email.indexOf("@") > 0)
      .map((row) => ({ id: row.id, label: \`\${row.entityid} (\${row.email})\` }));
  };

  /** Sends the totals to the warehouse, and tries again when it is busy. */
  function send${n}(totals, attempt) {
    const script = runtime.getCurrentScript();
    const url = script.getParameter({ name: "custscript_warehouse_url_${n}" });
    const response = https.post({
      url,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sent: new Date().toISOString(), totals }),
    });
    switch (response.code) {
      case 200:
      case 201:
        return JSON.parse(response.body);
      case 429:
        if (attempt < 3 && script.getRemainingUsage() > 100) {
          return send${n}(totals, attempt + 1);
        }
        break;
      default:
        log.audit({ title: "send${n}", details: response.body });
    }
    return null;
  }

  // What a review would find: each of these is a mistake that a rule reports.
  function report${n}(ids, name) {
    const rows = query.runSuiteQL({
      query: "SELECT id FROM customer WHERE entityid = '" + name + "' LIMIT 10",
    });
    for (const id of ids) {
      const fields = search.lookupFields({
        type: search.Type.CUSTOMERS,
        id,
        columns: "email",
      });
      log.debug(fields.email, id);
    }
    search.create({ type: "customer", filter: [] }).run().each((result) => {
      log.audit({ details: result.id });
    });
    const page = https.get({ url: "https://1234567.app.netsuite.com/x", header: {} });
    try {
      record.submitField("customer", page.code, { email: "" });
      record.load("customer", 5);
    } catch (e) {
      log.error({ title: "report${n}", details: JSON.stringify(e) });
      return e instanceof Error ? e.toSource() : rows;
    }
    return null;
  }

  function step${n}(id) {
    const lines = findLines${n}([id]);
    const { largest, totals } = sumByName${n}(lines);
    if (!largest) {
      return false;
    }
    const today = format.format({ value: new Date(), type: format.Type.DATE });
    updateOrder${n}(id, { custbody_largest: largest.name, custbody_checked: today });
    const customer = record.load({ type: record.Type.CUSTOMER });
    const copy = record.copy({ type: record.Type.SALES_ORDER, id });
    copyLines${n}(customer, copy, "item");
    report${n}([id], largest.name);
    const labels = customersOf${n}(largest.name, today).map((c) => c.label);
    return send${n}({ labels, totals }, 0) !== null;
  }
`;

/** Each script type's entry points, which run every group. */
const ENTRY_POINTS = {
  MapReduceScript: `
  const getInputData = () => findLines0([1, 2, 3]);
  const map = (context) => {
    const line = JSON.parse(context.value);
    context.write({ key: line.name, value: line.id });
  };
  const reduce = (context) => {
    for (const id of context.values) {
      steps.forEach((step) => step(id));
    }
  };
  const summarize = (summary) => {
    log.audit({ title: "usage", details: summary.usage });
  };
  return { getInputData, map, reduce, summarize };`,
  Suitelet: `
  const onRequest = (context) => {
    const { id } = context.request.parameters;
    const done = steps.filter((step) => step(id));
    context.response.write({ output: String(done.length) });
  };
  return { onRequest };`,
  UserEventScript: `
  const afterSubmit = (context) => {
    if (context.type === context.UserEventType.DELETE) {
      return;
    }
    steps.forEach((step) => step(context.newRecord.id));
  };
  return { afterSubmit };`,
};

const GROUPS = 44;

/** One script for each of three script types, by file name. */
export function largeScripts(): Record<string, string> {
  const numbers = Array.from({ length: GROUPS }, (_, n) => n);
  const names = Object.keys(MODULES).join(", ");
  const list = Object.values(MODULES).map((name) => `"${name}"`);
  return Object.fromEntries(
    Object.entries(ENTRY_POINTS).map(([type, entryPoints]) => [
      `${type}.js`,
      `/**
 * @NApiVersion 2.1
 * @NScriptType ${type}
 */
define([${list.join(", ")}], (${names}) => {${numbers.map(group).join("")}
  const steps = [${numbers.map((n) => `step${n}`).join(", ")}];
${entryPoints}
});
`,
    ]),
  );
}
