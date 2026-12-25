/**
 * Does `query.runSuiteQL` skip rows for `OFFSET ? ROWS` with a bound value, or
 * for an `OFFSET` in a subquery? suiteql-syntax showed a literal `OFFSET` runs
 * and is ignored; a bound one was never run (#400), and the subquery form was
 * only seen through the AI connector.
 *
 * Every query reads five literal rows from DUAL, sorted, so it needs no
 * permission and returns no account data. Each case gives the rows and a
 * reading: "applied" when they are the rows a working OFFSET leaves, "ignored"
 * when they are the rows without it, "same either way" for an offset of 0.
 * Controls: no OFFSET, a literal one, and a bound `WHERE n > ?`, which shows
 * that `params` are bound at all.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @contradiction C-042
 */
define(["N/query"], (query) => ({
  run() {
    const ROWS = [1, 2, 3, 4, 5];
    const FIVE = `(${ROWS.map((n) => `SELECT ${n} AS n FROM DUAL`).join(" UNION ALL ")})`;
    const SORTED = `SELECT n FROM ${FIVE} ORDER BY n`;
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    const result = {};
    /** Runs one query; `skip` and `take` are what the clause asks for. */
    const ask = (key, sql, params, skip, take = ROWS.length) => {
      const applied = ROWS.slice(skip, skip + take);
      const ignored = ROWS.slice(0, take);
      try {
        const options = { query: sql };
        if (params) options.params = params;
        const rows = query
          .runSuiteQL(options)
          .asMappedResults()
          .map((row) => Number(row.n));
        let reading = "neither";
        if (same(rows, applied)) {
          reading = same(applied, ignored) ? "same either way" : "applied";
        } else if (same(rows, ignored)) {
          reading = "ignored";
        }
        result[key] = { reading, rows };
      } catch (e) {
        result[key] = `THROWS: ${e.name}: ${e.message}`;
      }
    };

    ask("control: no OFFSET", SORTED, undefined, 0);
    ask(
      "control: WHERE n > ?, params [2]",
      `SELECT n FROM ${FIVE} WHERE n > ? ORDER BY n`,
      [2],
      2,
    );
    ask("control: OFFSET 2 ROWS", `${SORTED} OFFSET 2 ROWS`, undefined, 2);
    ask(
      "control: OFFSET 2 ROWS FETCH NEXT 2 ROWS ONLY",
      `${SORTED} OFFSET 2 ROWS FETCH NEXT 2 ROWS ONLY`,
      undefined,
      2,
      2,
    );

    // 7 is past the last row: a working OFFSET leaves none.
    for (const skip of [0, 2, 7]) {
      ask(
        `OFFSET ? ROWS, params [${skip}]`,
        `${SORTED} OFFSET ? ROWS`,
        [skip],
        skip,
      );
      ask(
        `OFFSET ? ROWS FETCH NEXT 2 ROWS ONLY, params [${skip}]`,
        `${SORTED} OFFSET ? ROWS FETCH NEXT 2 ROWS ONLY`,
        [skip],
        skip,
        2,
      );
    }
    ask(
      "OFFSET ? ROWS FETCH NEXT ? ROWS ONLY, params [2, 2]",
      `${SORTED} OFFSET ? ROWS FETCH NEXT ? ROWS ONLY`,
      [2, 2],
      2,
      2,
    );

    const inner = (clause) => `SELECT n FROM (${SORTED} ${clause}) ORDER BY n`;
    ask("subquery: OFFSET 2 ROWS", inner("OFFSET 2 ROWS"), undefined, 2);
    ask(
      "subquery: OFFSET 2 ROWS FETCH NEXT 2 ROWS ONLY",
      inner("OFFSET 2 ROWS FETCH NEXT 2 ROWS ONLY"),
      undefined,
      2,
      2,
    );
    ask("subquery: OFFSET ? ROWS, params [2]", inner("OFFSET ? ROWS"), [2], 2);
    ask(
      "subquery: OFFSET ? ROWS FETCH NEXT 2 ROWS ONLY, params [2]",
      inner("OFFSET ? ROWS FETCH NEXT 2 ROWS ONLY"),
      [2],
      2,
      2,
    );
    return result;
  },
}));
