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
 * transactions are real records. Every query reads only the newest 500
 * transaction ids (from `MAX(id)`), since unbounded scans timed out at about
 * 45 s (#228); a 30 s budget skips the rest. The counts change with the
 * sandbox's data, so this probe has no expected output; what matters is which
 * queries throw and whether the `mainline` counts add up. It declares Find Transaction and view access to the
 * transaction types a sandbox is likely to hold, since SuiteQL returns only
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
    // Unbounded scans of every transaction line took longer than the 45 s a
    // permissioned RESTlet probe gets, twice (#228). So every query reads
    // only the newest transactions, from a floor id found first, and a time
    // budget skips what is left rather than lose the whole result.
    const window = 500;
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
    let floor;
    t(
      "floor: newest transaction id minus the window",
      timed(() => {
        const max = query
          .runSuiteQL({ query: "SELECT MAX(t.id) AS n FROM transaction t" })
          .asMappedResults()[0].n;
        floor = Number(max) - window;
        return `found: ${Number.isFinite(floor)}`;
      }),
    );
    if (!Number.isFinite(floor)) return result;
    const params = [floor];
    const count = (sql) =>
      query.runSuiteQL({ params, query: sql }).asMappedResults()[0].n;
    const rowCount = (sql) =>
      query.runSuiteQL({ params, query: sql }).asMappedResults().length;
    const lineWhere = "tl.transaction > ?";
    const txWhere = "t.id > ?";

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
        `count: ${key}`,
        timed(() =>
          count(
            `SELECT COUNT(*) AS n FROM transactionline tl WHERE ${lineWhere}${lines[key]}`,
          ),
        ),
      );
    }
    t(
      "count: transactions",
      timed(() =>
        count(`SELECT COUNT(*) AS n FROM transaction t WHERE ${txWhere}`),
      ),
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
        timed(() => rowCount(groupings[key])),
      );
    }
    return result;
  },
}));
