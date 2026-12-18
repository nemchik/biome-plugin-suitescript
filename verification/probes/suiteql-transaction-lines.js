/**
 * Does `mainline` filter `TransactionLine` in SuiteQL, and does `BUILTIN.DF()`
 * work with `SELECT DISTINCT` and `GROUP BY`? SAFE pitfall 53 says
 * `MainLine = 'T'` and `'F'` work; the SAFE quick reference says
 * `mainline = 'F'` is unreliable and to filter on `item IS NOT NULL` (C-021).
 * The SAFE performance reference says `BUILTIN.DF()` with `DISTINCT` or
 * `GROUP BY` throws "Invalid or unsupported search"; its own `N/cache` sample
 * does both (C-023).
 *
 * Output is row counts and query times only, never a value or an id:
 * transactions are real records. One small `ROWNUM` query per transaction
 * type (sales order, invoice, journal) picks a few ids, and every other query
 * is filtered to them with `IN (?, ...)`: no `MAX()`, no `COUNT(*)` and no
 * unfiltered scan, since unbounded counts and then a `MAX(id)` bound both
 * timed out at about 45 s (#228). Picking per type matters for C-023: a
 * single pick drew one type only, so every grouping returned one row with or
 * without `BUILTIN.DF()`. The result reports the picks per type (0 for a type
 * with no records) and how many types they span; a comparison means something
 * only when that is 2 or more. A 30 s budget skips what is left. The counts
 * change with the sandbox's data, so this probe has no expected output; what
 * matters is which queries throw, whether each `BUILTIN.DF()` grouping
 * returns as many rows as its control, and whether the `mainline` counts add
 * up (one `'T'` row per picked transaction); "lines by type" counts the
 * picked lines per type, by `mainline` value and with an item. It declares Find Transaction and
 * view access to the transaction types it picks, since SuiteQL returns only
 * rows the role may see.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @permission TRAN_FIND VIEW
 * @permission TRAN_SALESORD VIEW
 * @permission TRAN_CUSTINVC VIEW
 * @permission TRAN_JOURNAL VIEW
 * @contradiction C-021
 * @contradiction C-023
 */
define(["N/query"], (query) => ({
  run() {
    const result = {};
    const t = (key, fn) => {
      try {
        result[key] = fn();
      } catch (e) {
        result[key] = `THROWS: ${e.name}: ${e.message}`;
      }
    };
    t("engine", () => ({
      graal: typeof Graal,
      guess:
        typeof Object.prototype.toSource === "function"
          ? "2.0"
          : typeof Promise === "function"
            ? "2.1"
            : "unknown",
      promise: typeof Promise,
      toSource: typeof Object.prototype.toSource,
    }));
    // Unbounded COUNT(*) over transactionline, and then a MAX(id) bound,
    // took longer than the 45 s a permissioned RESTlet probe gets (#228). So
    // one ROWNUM query per type picks a few transaction ids, every other
    // query reads only their rows by id, and a time budget skips what is left
    // rather than lose the whole result. The types are the ones the probe has
    // VIEW on, so the groupings see more than one type.
    const types = ["SalesOrd", "CustInvc", "Journal"];
    const pick = 3;
    const budgetMs = 30000;
    const started = Date.now();
    const timed = (fn) => () => {
      if (Date.now() - started > budgetMs) {
        return `SKIPPED: over the ${budgetMs / 1000} s budget`;
      }
      const at = Date.now();
      const value = fn();
      return { ms: Date.now() - at, value };
    };
    const ids = [];
    const counts = {};
    const typeOf = {};
    t(
      "picked transactions",
      timed(() => {
        for (const type of types) {
          const found = query
            .runSuiteQL({
              params: [type],
              query: `SELECT t.id AS id FROM transaction t WHERE t.type = ? AND ROWNUM <= ${pick}`,
            })
            .asMappedResults()
            .map((row) => row.id);
          counts[type] = found.length;
          ids.push(...found);
          for (const id of found) typeOf[String(id)] = type;
        }
        return counts;
      }),
    );
    if (ids.length === 0) return result;
    t(
      "picked types",
      timed(() => Object.values(counts).filter((n) => n > 0).length),
    );
    const inList = `IN (${ids.map(() => "?").join(", ")})`;
    const rows = (sql) =>
      query.runSuiteQL({ params: ids, query: sql }).asMappedResults().length;
    const lineWhere = `tl.transaction ${inList}`;
    const txWhere = `t.id ${inList}`;

    // C-021: one row per transaction for mainline 'T', the rest for 'F'.
    const lines = {
      "all lines": "",
      "item IS NOT NULL": " AND tl.item IS NOT NULL",
      "MainLine = 'T' (SAFE's spelling)": " AND tl.MainLine = 'T'",
      "mainline = 'F'": " AND tl.mainline = 'F'",
      "mainline = 'F' AND item IS NOT NULL":
        " AND tl.mainline = 'F' AND tl.item IS NOT NULL",
      "mainline = 'T'": " AND tl.mainline = 'T'",
      "mainline = 'T' AND item IS NOT NULL":
        " AND tl.mainline = 'T' AND tl.item IS NOT NULL",
      "mainline IS NULL": " AND tl.mainline IS NULL",
    };
    for (const key of Object.keys(lines)) {
      t(
        `rows: ${key}`,
        timed(() =>
          rows(
            `SELECT tl.id AS id FROM transactionline tl WHERE ${lineWhere}${lines[key]}`,
          ),
        ),
      );
    }

    // C-021 per type: the picked lines counted in JS by their transaction's
    // type, so the page can say which types have one 'T' row each.
    t(
      "lines by type",
      timed(() => {
        const byType = {};
        for (const type of types) {
          byType[type] = {
            lines: 0,
            "mainline 'F'": 0,
            "mainline 'F' with item": 0,
            "mainline 'T'": 0,
            "mainline 'T' with item": 0,
            "mainline NULL": 0,
            "mainline other": 0,
            "transactions picked": counts[type],
          };
        }
        const found = query
          .runSuiteQL({
            params: ids,
            query: `SELECT tl.transaction AS transaction, tl.mainline AS mainline, tl.item AS item FROM transactionline tl WHERE ${lineWhere}`,
          })
          .asMappedResults();
        for (const line of found) {
          const entry = byType[typeOf[String(line.transaction)]];
          if (!entry) continue;
          entry.lines += 1;
          const item = line.item !== null && line.item !== undefined;
          if (line.mainline === "T" || line.mainline === "F") {
            entry[`mainline '${line.mainline}'`] += 1;
            if (item) entry[`mainline '${line.mainline}' with item`] += 1;
          } else if (line.mainline === null || line.mainline === undefined) {
            entry["mainline NULL"] += 1;
          } else {
            entry["mainline other"] += 1;
          }
        }
        return byType;
      }),
    );

    // C-023: row counts of each grouping, so a throw is the only signal.
    const groupings = {
      "DISTINCT BUILTIN.DF(t.status)": `SELECT DISTINCT BUILTIN.DF(t.status) AS s FROM transaction t WHERE ${txWhere}`,
      "DISTINCT BUILTIN.DF(t.type), t.type": `SELECT DISTINCT t.type AS ty, BUILTIN.DF(t.type) AS name FROM transaction t WHERE ${txWhere}`,
      "DISTINCT t.type (control)": `SELECT DISTINCT t.type AS ty FROM transaction t WHERE ${txWhere}`,
      "GROUP BY BUILTIN.DF(t.type)": `SELECT BUILTIN.DF(t.type) AS name, COUNT(*) AS n FROM transaction t WHERE ${txWhere} GROUP BY BUILTIN.DF(t.type)`,
      "GROUP BY t.type (control)": `SELECT t.type AS ty, COUNT(*) AS n FROM transaction t WHERE ${txWhere} GROUP BY t.type`,
      "GROUP BY t.type with BUILTIN.DF in SELECT": `SELECT t.type AS ty, BUILTIN.DF(t.type) AS name, COUNT(*) AS n FROM transaction t WHERE ${txWhere} GROUP BY t.type, BUILTIN.DF(t.type)`,
    };
    for (const key of Object.keys(groupings)) {
      t(
        `rows: ${key}`,
        timed(() => rows(groupings[key])),
      );
    }
    return result;
  },
}));
