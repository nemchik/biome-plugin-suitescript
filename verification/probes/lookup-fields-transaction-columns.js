/**
 * Does `search.lookupFields` read the transaction fields `record.load` gives
 * under the same name? `noRecordLoadForLookup` offers it in place of a load, but
 * it takes search columns, not record fields. Oracle's records reference has
 * `subtotal` and `createddate` as body fields of transactions and `buildable` as
 * a body field of an assembly build only, none of them as a transaction search
 * column; it lists `datecreated` as a column of other records and an
 * opportunity, `shipzip` as a column of another record only, and does not have
 * `taxamountoverride` at all.
 *
 * One small `ROWNUM` query picks three records of each type, and each is loaded
 * once. Every column is looked up on its own, so a refused one hides nothing;
 * once a type refuses a column the other records of that type skip it. For each
 * answer: what the lookup gave, what the loaded record has, and whether they are
 * equal. `datecreated` is compared with the record's `createddate`, and `shipzip`
 * with the shipping address's `zip` when the record has no such field. An equal
 * empty value proves nothing and says so.
 *
 * Controls: `trandate`, which both should give, and a made-up column. The last
 * case per type asks for both in one call, to see whether one refused column
 * loses the rest.
 *
 * Read only. Transactions are real records, so it prints no value and no id,
 * only kinds and comparisons. A 28 s budget reports what is left as skipped.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @permission TRAN_FIND VIEW
 * @permission TRAN_SALESORD VIEW
 * @permission TRAN_CUSTINVC VIEW
 * @permission TRAN_PURCHORD VIEW
 * @permission TRAN_BUILD VIEW
 * @rule noRecordLoadForLookup
 */
define(["N/format", "N/query", "N/record", "N/search"], (
  format,
  query,
  record,
  search,
) => ({
  run() {
    const started = Date.now();
    const BUDGET_MS = 28000;
    const outOfTime = () => Date.now() - started > BUDGET_MS;
    const SKIPPED = `SKIPPED: over the ${BUDGET_MS / 1000} s budget`;
    const TYPES = {
      assemblybuild: "Build",
      invoice: "CustInvc",
      purchaseorder: "PurchOrd",
      salesorder: "SalesOrd",
    };
    const MADE_UP = "ssv_no_such_column";
    const COLUMNS = [
      "trandate",
      MADE_UP,
      "buildable",
      "subtotal",
      "taxamountoverride",
      "shipzip",
      "createddate",
      "datecreated",
    ];
    const DATES = {
      createddate: format.Type.DATETIME,
      datecreated: format.Type.DATETIME,
      trandate: format.Type.DATE,
    };
    // An error can quote a value or an id.
    const refusal = (e) =>
      `THROWS: ${e?.name}: ${String(e?.message).replace(/\d{3,}/g, "<N>")}`;
    const isEmpty = (value) =>
      value === undefined || value === null || value === "";

    /** What the loaded record has for a column: `{ from, value }`. */
    const onRecord = (rec, column) => {
      const fields = rec.getFields();
      const read = (fieldId) => ({
        from: `field ${fieldId}`,
        value: rec.getValue({ fieldId }),
      });
      if (fields.includes(column)) return read(column);
      if (column === "datecreated" && fields.includes("createddate")) {
        return read("createddate");
      }
      if (column === "shipzip") {
        const address = rec.getSubrecord({ fieldId: "shippingaddress" });
        return {
          from: "shipping address zip",
          value: address?.getValue({ fieldId: "zip" }),
        };
      }
      return { from: "no such field" };
    };
    const same = (column, looked, value) => {
      if (isEmpty(looked) && isEmpty(value)) return "both empty";
      if (isEmpty(looked)) return "only the record has a value";
      if (isEmpty(value)) return "only the lookup has a value";
      const type = DATES[column];
      if (type) {
        const parsed = format.parse({ type, value: looked });
        const minutes = Math.floor(value.getTime() / 60000);
        const apart = Math.floor(parsed.getTime() / 60000) - minutes;
        return Number.isNaN(apart)
          ? "not comparable: not a date"
          : apart === 0
            ? "equal"
            : `different: ${apart} minutes apart`;
      }
      if (typeof value === "number") {
        if (Number(looked) === value) return "equal";
        return Number(looked) === -value ? "equal, sign reversed" : "different";
      }
      return String(looked) === String(value) ? "equal" : "different";
    };
    const kind = (value) =>
      Array.isArray(value)
        ? `array of ${value.length}`
        : isEmpty(value)
          ? "empty"
          : typeof value;

    const lookUp = (type, id, rec, column) => {
      let answer;
      try {
        answer = search.lookupFields({ columns: [column], id, type });
      } catch (e) {
        return { refused: true, text: refusal(e) };
      }
      if (!answer || !Object.hasOwn(answer, column)) {
        return { text: "returned, without the column" };
      }
      const looked = answer[column];
      const text = { lookup: kind(looked) };
      try {
        const { from, value } = onRecord(rec, column);
        text.record = from;
        text.compared =
          from === "no such field"
            ? "nothing to compare"
            : same(column, looked, value);
      } catch (e) {
        text.compared = refusal(e);
      }
      return { text };
    };

    const result = {};
    for (const [type, code] of Object.entries(TYPES)) {
      const out = {};
      result[type] = out;
      if (outOfTime()) {
        out.records = SKIPPED;
        continue;
      }
      let ids;
      try {
        ids = query
          .runSuiteQL({
            params: [code],
            query:
              "SELECT t.id AS id FROM transaction t WHERE t.type = ? AND ROWNUM <= 3",
          })
          .asMappedResults()
          .map((row) => row.id);
      } catch (e) {
        out.records = refusal(e);
        continue;
      }
      out.records = ids.length;
      const refused = new Set();
      ids.forEach((id, index) => {
        const label = `record ${index + 1}`;
        if (outOfTime()) {
          out[label] = SKIPPED;
          return;
        }
        let rec;
        try {
          rec = record.load({ id, type });
        } catch (e) {
          out[label] = `record.load ${refusal(e)}`;
          return;
        }
        const columns = {};
        out[label] = columns;
        for (const column of COLUMNS) {
          if (refused.has(column)) {
            columns[column] = "not asked again: refused on an earlier record";
          } else if (outOfTime()) {
            columns[column] = SKIPPED;
          } else {
            const { refused: wasRefused, text } = lookUp(type, id, rec, column);
            columns[column] = text;
            if (wasRefused) refused.add(column);
          }
        }
        if (index > 0) return;
        const both = "trandate and the made-up column in one call";
        if (outOfTime()) {
          columns[both] = SKIPPED;
          return;
        }
        try {
          const answer = search.lookupFields({
            columns: ["trandate", MADE_UP],
            id,
            type,
          });
          columns[both] =
            `returned: ${Object.keys(answer).sort().join(", ") || "nothing"}`;
        } catch (e) {
          columns[both] = refusal(e);
        }
      });
    }
    return result;
  },
}));
