/**
 * Does `FETCH FIRST n ROWS ONLY` limit the rows of a top-level `UNION ALL`,
 * `UNION`, `INTERSECT` or `MINUS`, or only when the set is wrapped in a subquery
 * and FETCH stands outside it? `noSuiteQLLimit` suggests `FETCH FIRST` in place
 * of `LIMIT`. Through the AI connector FETCH was ignored after each top-level
 * set, after one in parentheses and inside the subquery; it was never run
 * through `N/query`.
 *
 * Two branches of four literal rows each from DUAL, so it needs no permission
 * and returns no account data. Each case asks for one row, and the number of
 * rows says what was limited: one for the whole set, every row when the clause
 * was ignored, and `lastOnly` when it bound to the last branch, whose first row
 * (6) is chosen so that the three counts differ. Controls: each set with no
 * FETCH, and FETCH on one branch alone. The ROWNUM cases are the other ways to
 * limit: in the last branch only, and around a sorted subquery, where the row
 * must also be the highest one.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @rule noSuiteQLLimit
 */
define(["N/query"], (query) => ({
  run() {
    const branch = (numbers) =>
      `SELECT n FROM (${numbers.map((n) => `SELECT ${n} AS n FROM DUAL`).join(" UNION ALL ")})`;
    const FIRST = branch([1, 2, 3, 4]);
    const LAST = branch([6, 5, 4, 3]);
    const FETCH = "FETCH FIRST 1 ROWS ONLY";
    /** Each set, its rows, and its rows if only the last branch gave one, the 6. */
    const SETS = [
      { all: 8, lastOnly: 5, set: "UNION ALL" },
      { all: 6, lastOnly: 5, set: "UNION" },
      { all: 2, lastOnly: 0, set: "INTERSECT" },
      { all: 2, lastOnly: 4, set: "MINUS" },
    ];
    const result = {};
    const ask = (key, sql, { all, lastOnly }) => {
      try {
        const rows = query
          .runSuiteQL({ query: sql })
          .asMappedResults()
          .map((row) => Number(row.n));
        let reading = "neither";
        if (rows.length === 1) reading = "limited the whole";
        else if (rows.length === all) reading = "not limited";
        else if (rows.length === lastOnly) {
          reading = "limited the last branch only";
        }
        result[key] = { count: rows.length, reading, rows };
      } catch (e) {
        result[key] = `THROWS: ${e.name}: ${e.message}`;
      }
    };

    ask("control: one branch, FETCH", `${FIRST} ${FETCH}`, { all: 4 });
    for (const counts of SETS) {
      const { set } = counts;
      const both = `${FIRST} ${set} ${LAST}`;
      ask(`control: ${set}, no FETCH`, both, counts);
      ask(`${set}, FETCH`, `${both} ${FETCH}`, counts);
      ask(
        `${set} in a subquery, FETCH outside`,
        `SELECT n FROM (${both}) ${FETCH}`,
        counts,
      );
      if (!set.startsWith("UNION")) continue;
      ask(`${set}, ORDER BY n, FETCH`, `${both} ORDER BY n ${FETCH}`, counts);
      ask(`${set}, ORDER BY 1, FETCH`, `${both} ORDER BY 1 ${FETCH}`, counts);
      ask(`${set}, FETCH NEXT`, `${both} FETCH NEXT 1 ROWS ONLY`, counts);
      ask(`${set} in parentheses, FETCH`, `(${both}) ${FETCH}`, counts);
      ask(
        `${set} in a subquery, FETCH inside`,
        `SELECT n FROM (${both} ${FETCH})`,
        counts,
      );
      ask(
        `${set} in a subquery, ORDER BY n and FETCH outside`,
        `SELECT n FROM (${both}) ORDER BY n ${FETCH}`,
        counts,
      );
      const sorted = `${set} sorted in a subquery, ROWNUM <= 1 outside`;
      ask(
        sorted,
        `SELECT n FROM (${both} ORDER BY n DESC) WHERE ROWNUM <= 1`,
        counts,
      );
      if (result[sorted].rows) {
        result[sorted].isTheHighest = result[sorted].rows[0] === 6;
      }
    }
    ask(
      "UNION ALL, ROWNUM <= 1 in the last branch",
      `${FIRST} UNION ALL ${LAST} WHERE ROWNUM <= 1`,
      SETS[0],
    );
    return result;
  },
}));
