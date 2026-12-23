/**
 * Which columns does `search.lookupFields` accept on a sales order, a purchase
 * order and other common transactions, and does each give what the loaded record
 * has (#323)? `noRecordLoadForLookup` offers it in place of a load.
 * lookup-fields-transaction-columns settled eight columns on invoices and
 * assembly builds and ran out of time before the other two types, so this takes
 * one type per run. `--param type=invoice` repeats a type whose answers are known.
 *
 * COLUMNS holds body fields Oracle's records reference lists on these types,
 * whether or not it lists them as search columns, then a few search columns that
 * may hold a refused field's value (RENAMED).
 *
 * They are asked in sets. A refusal loses the whole call and names one column, so
 * that column is dropped and the rest asked again until the set is accepted. If a
 * refusal names no column of the set, its text is printed and the set is asked
 * one column at a time. Up to three records are then loaded and compared. With
 * the time left, each refused column is asked once more on its own.
 *
 * It starts no new lookup of a set after 13 s, to leave time to compare, and no new
 * step at all after 22 s. A set that did not finish is not reported:
 * `next from` gives the number to run again with, `--param from=<number>` (0 the
 * first time), so a slow run costs no deploy.
 *
 * Controls: `trandate`, which should be accepted and equal, and a made-up column,
 * which should be refused. Two empty values are "both empty", which proves
 * nothing about the value.
 *
 * Read only. Transactions are real records, so it prints no value and no id, only
 * column names, kinds and comparisons.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @param type ^(salesorder|purchaseorder|invoice|estimate|cashsale|creditmemo|returnauthorization|itemfulfillment|itemreceipt|vendorbill|customerpayment|journalentry)$
 * @param from ^[0-9]{1,2}$
 * @permission TRAN_FIND VIEW
 * @permission TRAN_SALESORD VIEW
 * @permission TRAN_PURCHORD VIEW
 * @permission TRAN_CUSTINVC VIEW
 * @permission TRAN_ESTIMATE VIEW
 * @permission TRAN_CASHSALE VIEW
 * @permission TRAN_CUSTCRED VIEW
 * @permission TRAN_RTNAUTH VIEW
 * @permission TRAN_ITEMSHIP VIEW
 * @permission TRAN_ITEMRCPT VIEW
 * @permission TRAN_VENDBILL VIEW
 * @permission TRAN_CUSTPYMT VIEW
 * @permission TRAN_JOURNAL VIEW
 * @timeout 45
 * @rule noRecordLoadForLookup
 */
define(["N/format", "N/query", "N/record", "N/search"], (
  format,
  query,
  record,
  search,
) => ({
  run({ type, from }) {
    const started = Date.now();
    const SETS_MS = 13000;
    const BUDGET_MS = 22000;
    const outOfTime = (limit = BUDGET_MS) => Date.now() - started > limit;
    const SKIPPED = `SKIPPED: over the ${BUDGET_MS / 1000} s budget`;
    /** The type's code in SuiteQL's `transaction.type`. */
    const CODES = {
      cashsale: "CashSale",
      creditmemo: "CustCred",
      customerpayment: "CustPymt",
      estimate: "Estimate",
      invoice: "CustInvc",
      itemfulfillment: "ItemShip",
      itemreceipt: "ItemRcpt",
      journalentry: "Journal",
      purchaseorder: "PurchOrd",
      returnauthorization: "RtnAuth",
      salesorder: "SalesOrd",
      vendorbill: "VendBill",
    };
    const SET_SIZE = 12;
    const COLUMNS = [
      // Body fields most scripts read, with both controls.
      ["trandate", "ssv_no_such_column", "tranid", "entity", "memo", "total"],
      ["status", "subtotal", "createddate", "taxamountoverride", "taxtotal"],
      ["discounttotal", "shippingcost", "handlingcost", "orderstatus"],
      [
        "approvalstatus",
        "currency",
        "exchangerate",
        "subsidiary",
        "department",
      ],
      ["class", "location", "createdfrom", "terms", "shipmethod", "shipdate"],
      ["duedate", "salesrep", "otherrefnum", "postingperiod", "billaddress"],
      ["shipaddress", "lastmodifieddate", "externalid", "customform"],
      // Fewer types have these.
      ["currencyname", "currencysymbol", "discountitem", "discountrate"],
      ["couponcode", "promocode", "taxitem", "taxrate", "email", "message"],
      ["source", "balance", "account", "employee", "linkedtrackingnumbers"],
      ["tobeemailed", "tobeprinted", "istaxable", "fob", "nexus", "salesgroup"],
      // Search columns, some of them for a field above by another name.
      [
        "datecreated",
        "statusref",
        "shippingamount",
        "netamountnotax",
        "amount",
      ],
      ["discountamount", "amountpaid", "amountremaining", "trackingnumbers"],
      ["shipzip"],
    ].flat();
    /** The record field a search column may be another name for. */
    const RENAMED = {
      amount: "total",
      datecreated: "createddate",
      discountamount: "discounttotal",
      netamountnotax: "subtotal",
      shippingamount: "shippingcost",
      statusref: "status",
      trackingnumbers: "linkedtrackingnumbers",
    };

    // An error can quote a value, an id or a custom field.
    const refusal = (e) =>
      `THROWS: ${e?.name}: ${String(e?.message)
        .replace(/cust(?:body|col|entity|item|record|script)\w+/gi, "<custom>")
        .replace(/\d{3,}/g, "<N>")}`;
    const lookUp = (id, columns) =>
      search.lookupFields({ columns, id, type }) ?? {};
    /** The column a refusal names, at the end of its message. */
    const namedBy = (e, columns) => {
      const name = /:\s*(\w+)\.?\s*$/.exec(String(e?.message))?.[1];
      return columns.includes(name) ? name : undefined;
    };

    const result = { "columns in all": COLUMNS.length };
    let ids;
    try {
      ids = query
        .runSuiteQL({
          params: [CODES[type]],
          query:
            "SELECT t.id AS id FROM transaction t WHERE t.type = ? AND ROWNUM <= 3",
        })
        .asMappedResults()
        .map((row) => row.id);
    } catch (e) {
      result.records = refusal(e);
      return result;
    }
    result.records = ids.length;
    if (ids.length === 0) {
      result.records = "0: nothing was tested, the role sees none of this type";
      return result;
    }

    // Which columns are accepted, on the first record.
    const refused = {};
    const unmatched = {};
    /** What the first record's lookup gave, for every accepted column. */
    const answers = {};
    const missing = [];
    /** Settles one set: its accepted answers and refusals, or undefined when time ran out. */
    const settle = (set) => {
      const found = { answers: {}, missing: [], refused: {}, unmatched: {} };
      const keep = (answer, columns) => {
        for (const column of columns) {
          found.answers[column] = answer[column];
          if (!Object.hasOwn(answer, column)) found.missing.push(column);
        }
      };
      let left = set;
      while (left.length > 0) {
        if (outOfTime(SETS_MS)) return undefined;
        try {
          keep(lookUp(ids[0], left), left);
          return found;
        } catch (e) {
          const name = namedBy(e, left);
          if (name === undefined) {
            found.unmatched[left.join(", ")] = refusal(e);
            break;
          }
          found.refused[name] = refusal(e).replace(name, "<column>");
          left = left.filter((column) => column !== name);
        }
      }
      for (const column of left) {
        if (outOfTime(SETS_MS)) return undefined;
        try {
          keep(lookUp(ids[0], [column]), [column]);
        } catch (e) {
          found.refused[column] = refusal(e).replace(column, "<column>");
        }
      }
      return found;
    };
    let next = Number(from);
    while (next < COLUMNS.length) {
      const found = settle(COLUMNS.slice(next, next + SET_SIZE));
      if (!found) break;
      Object.assign(answers, found.answers);
      Object.assign(refused, found.refused);
      Object.assign(unmatched, found.unmatched);
      missing.push(...found.missing);
      next += SET_SIZE;
    }
    const accepted = Object.keys(answers);
    result["next from"] = next < COLUMNS.length ? next : "none, all were asked";
    result.accepted = accepted;
    result["accepted, but not in the answer"] = missing;
    /** Lists names under what they share. */
    const group = (entries) => {
      const groups = {};
      for (const [name, key] of entries) {
        groups[key] ??= [];
        groups[key].push(name);
      }
      return groups;
    };
    result.refused = group(Object.entries(refused));
    result["refusals that name no column asked for"] = unmatched;

    // What each accepted column gives, against the loaded record.
    const isEmpty = (value) =>
      value === undefined ||
      value === null ||
      value === "" ||
      (Array.isArray(value) && value.length === 0);
    const kind = (value) =>
      Array.isArray(value) ? `array of ${value.length}` : typeof value;
    const lines = (value) =>
      String(value)
        .replace(/<br\s*\/?>/gi, " ")
        .replace(/\s+/g, " ")
        .trim();
    const flag = (value) => ({ F: false, T: true })[value] ?? value;
    const compare = (column, looked, rec, fields) => {
      const own = fields.includes(column);
      const fieldId = own ? column : RENAMED[column];
      const as = own ? "" : ` (record field ${fieldId})`;
      if (!fields.includes(fieldId)) {
        return `no such record field, the lookup ${isEmpty(looked) ? "is empty" : "has a value"}`;
      }
      const value = rec.getValue({ fieldId });
      if (isEmpty(looked) && isEmpty(value)) return `both empty${as}`;
      if (isEmpty(looked)) {
        return value === 0 || value === false
          ? `the record has ${value}, the lookup is empty${as}`
          : `only the record has a value${as}`;
      }
      if (isEmpty(value)) return `only the lookup has a value${as}`;
      const kinds = `lookup ${kind(looked)}, record ${kind(value)}`;
      if (typeof value.getTime === "function") {
        const dateType = String(looked).includes(":")
          ? format.Type.DATETIME
          : format.Type.DATE;
        const parsed = format.parse({ type: dateType, value: looked });
        if (typeof parsed?.getTime !== "function") {
          return `not comparable, ${kinds}${as}`;
        }
        const minutes = (date) => Math.floor(date.getTime() / 60000);
        const apart = minutes(parsed) - minutes(value);
        return `${apart === 0 ? "equal" : `different, ${apart} minutes apart`}${as}`;
      }
      if (typeof value === "boolean") {
        return `${flag(looked) === value ? "equal" : `different, ${kinds}`}${as}`;
      }
      if (typeof value === "number" && !Array.isArray(looked)) {
        const number = Number(String(looked).replace(/[,%]/g, ""));
        if (number === value) return `equal${as}`;
        return `${number === -value ? "equal, sign reversed" : `different, ${kinds}`}${as}`;
      }
      const values = [value].flat().map(String).join("|");
      const options = Array.isArray(looked) ? looked : [{ value: looked }];
      const join = (key) => options.map((o) => String(o?.[key])).join("|");
      if (join("value") === values) return `equal${as}`;
      if (join("text") === values) return `equal to the lookup's text${as}`;
      if (lines(join("value")) === lines(values)) {
        return `equal but for line breaks and spaces${as}`;
      }
      return `different, ${kinds}${as}`;
    };
    const seen = Object.fromEntries(accepted.map((column) => [column, {}]));
    const notes = {};
    ids.forEach((id, index) => {
      const label = `record ${index + 1}`;
      if (accepted.length === 0) return;
      if (outOfTime()) {
        notes[label] = SKIPPED;
        return;
      }
      try {
        const answer = index === 0 ? answers : lookUp(id, accepted);
        const rec = record.load({ id, type });
        const fields = rec.getFields();
        for (const column of accepted) {
          let verdict;
          try {
            verdict = compare(column, answer[column], rec, fields);
          } catch (e) {
            verdict = refusal(e);
          }
          seen[column][verdict] = (seen[column][verdict] ?? 0) + 1;
        }
        notes[label] = "compared";
      } catch (e) {
        notes[label] = refusal(e);
      }
    });
    result.loaded = notes;
    result.compared = group(
      Object.entries(seen).map(([column, verdicts]) => [
        column,
        Object.entries(verdicts)
          .map(([verdict, times]) => `${verdict} x${times}`)
          .join("; ") || "not compared",
      ]),
    );

    // Is a column refused in a set also refused on its own?
    const alone = { "accepted on its own": [], "not asked": [], refused: 0 };
    for (const column of Object.keys(refused)) {
      if (outOfTime()) {
        alone["not asked"].push(column);
        continue;
      }
      try {
        lookUp(ids[0], [column]);
        alone["accepted on its own"].push(column);
      } catch {
        alone.refused += 1;
      }
    }
    result["refused columns, asked again on their own"] = alone;
    result.seconds = Math.round((Date.now() - started) / 1000);
    return result;
  },
}));
