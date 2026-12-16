/**
 * Does `mainline` filter `TransactionLine` in SuiteQL, and does `BUILTIN.DF()`
 * work with `SELECT DISTINCT` and `GROUP BY`? SAFE pitfall 53 says
 * `MainLine = 'T'` and `'F'` work; the SAFE quick reference says
 * `mainline = 'F'` is unreliable and to filter on `item IS NOT NULL` (C-021).
 * The SAFE performance reference says `BUILTIN.DF()` with `DISTINCT` or
 * `GROUP BY` throws "Invalid or unsupported search"; its own `N/cache` sample
 * does both (C-023).
 *
 * Output is row counts only, never a value: transactions are real records.
 * The counts change with the sandbox's data, so this probe has no expected
 * output; what matters is which queries throw and whether the `mainline`
 * counts add up. It declares Find Transaction and view access to the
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
    const count = (sql) =>
      query.runSuiteQL({ query: sql }).asMappedResults()[0].n;
    const rowCount = (sql) =>
      query.runSuiteQL({ query: sql }).asMappedResults().length;

    // C-021: one row per transaction for mainline 'T', the rest for 'F'.
    const lines = {
      "all lines": "SELECT COUNT(*) AS n FROM transactionline tl",
      "item IS NOT NULL":
        "SELECT COUNT(*) AS n FROM transactionline tl WHERE tl.item IS NOT NULL",
      "MainLine = 'T' (SAFE's spelling)":
        "SELECT COUNT(*) AS n FROM transactionline tl WHERE tl.MainLine = 'T'",
      "mainline = 'F'":
        "SELECT COUNT(*) AS n FROM transactionline tl WHERE tl.mainline = 'F'",
      "mainline = 'F' AND item IS NOT NULL":
        "SELECT COUNT(*) AS n FROM transactionline tl WHERE tl.mainline = 'F' AND tl.item IS NOT NULL",
      "mainline = 'T'":
        "SELECT COUNT(*) AS n FROM transactionline tl WHERE tl.mainline = 'T'",
      "mainline = 'T' AND item IS NOT NULL":
        "SELECT COUNT(*) AS n FROM transactionline tl WHERE tl.mainline = 'T' AND tl.item IS NOT NULL",
      "mainline IS NULL":
        "SELECT COUNT(*) AS n FROM transactionline tl WHERE tl.mainline IS NULL",
      transactions: "SELECT COUNT(*) AS n FROM transaction t",
    };
    for (const key of Object.keys(lines)) {
      t(`count: ${key}`, () => count(lines[key]));
    }

    // C-023: row counts of each grouping, so a throw is the only signal.
    const groupings = {
      "DISTINCT BUILTIN.DF(t.status)":
        "SELECT DISTINCT BUILTIN.DF(t.status) AS s FROM transaction t",
      "DISTINCT BUILTIN.DF(t.type), t.type":
        "SELECT DISTINCT t.type AS ty, BUILTIN.DF(t.type) AS name FROM transaction t",
      "DISTINCT t.type (control)":
        "SELECT DISTINCT t.type AS ty FROM transaction t",
      "GROUP BY BUILTIN.DF(t.type)":
        "SELECT BUILTIN.DF(t.type) AS name, COUNT(*) AS n FROM transaction t GROUP BY BUILTIN.DF(t.type)",
      "GROUP BY t.type (control)":
        "SELECT t.type AS ty, COUNT(*) AS n FROM transaction t GROUP BY t.type",
      "GROUP BY t.type with BUILTIN.DF in SELECT":
        "SELECT t.type AS ty, BUILTIN.DF(t.type) AS name, COUNT(*) AS n FROM transaction t GROUP BY t.type, BUILTIN.DF(t.type)",
    };
    for (const key of Object.keys(groupings)) {
      t(`rows: ${key}`, () => rowCount(groupings[key]));
    }
    return result;
  },
}));
