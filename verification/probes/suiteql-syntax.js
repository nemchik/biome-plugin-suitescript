/**
 * Which SuiteQL row-limiting, `WITH` and alias forms run? The AI connector
 * skill says no `WITH`/CTE and no `OFFSET`/`FETCH` (use `ROWNUM`); the SAFE
 * quick reference (pitfall 37) says SuiteQL returns every alias in lower
 * case. A rule for `LIMIT`, `WITH` or a mixed-case `AS` is built only where
 * this shows a failure (spec #192, user story 82). Every query reads `DUAL`,
 * so it needs no permission and returns no account data. Each value is the
 * mapped rows, so the alias case is visible in the keys.
 *
 * No rule or contradiction yet: #234 builds the rules from it.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @tooling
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
    const rows = (sql) => query.runSuiteQL({ query: sql }).asMappedResults();
    const three =
      "SELECT 1 AS n FROM DUAL UNION ALL SELECT 2 AS n FROM DUAL UNION ALL SELECT 3 AS n FROM DUAL";
    const queries = {
      "AS camelCase": "SELECT 1 AS myValue FROM DUAL",
      "AS lower case (control)": "SELECT 1 AS myvalue FROM DUAL",
      "AS quoted camelCase": 'SELECT 1 AS "myValue" FROM DUAL',
      "AS upper case": "SELECT 1 AS MYVALUE FROM DUAL",
      "FETCH FIRST 2 ROWS ONLY": `SELECT n FROM (${three}) FETCH FIRST 2 ROWS ONLY`,
      "LIMIT 2": `SELECT n FROM (${three}) LIMIT 2`,
      "OFFSET 1 ROWS FETCH NEXT 1 ROWS ONLY": `SELECT n FROM (${three}) ORDER BY n OFFSET 1 ROWS FETCH NEXT 1 ROWS ONLY`,
      "ROWNUM <= 2": `SELECT n FROM (${three}) WHERE ROWNUM <= 2`,
      "subquery instead of WITH (control)":
        "SELECT n FROM (SELECT 1 AS n FROM DUAL) x",
      "TOP 2": `SELECT TOP 2 n FROM (${three})`,
      "WITH (CTE)": "WITH x AS (SELECT 1 AS n FROM DUAL) SELECT n FROM x",
      "WITH, two CTEs":
        "WITH x AS (SELECT 1 AS n FROM DUAL), y AS (SELECT n + 1 AS m FROM x) SELECT m FROM y",
    };
    for (const key of Object.keys(queries)) {
      t(key, () => rows(queries[key]));
    }
    t("runSuiteQLPaged pageSize 5, first page", () => {
      const paged = query.runSuiteQLPaged({
        pageSize: 5,
        query: `SELECT n FROM (${three}) ORDER BY n`,
      });
      return { count: paged.count, pages: paged.pageRanges.length };
    });
    return result;
  },
}));
