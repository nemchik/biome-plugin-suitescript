/**
 * Does `OFFSET` skip rows in `query.runSuiteQLPaged`? `runSuiteQL` ignores a
 * literal one (suiteql-syntax); the paged call builds its own paging around the
 * query, so it could differ, and `runSuiteQLPaged` is the way to page that the
 * SuiteQL rules suggest (#400).
 *
 * Every query reads twelve literal rows from DUAL, sorted, with a page size of
 * 5 (the lowest allowed), so it needs no permission and returns no account
 * data. Each case gives `count`, the number of page ranges, the rows of each
 * page and a reading: "applied" when all the pages together are the rows a
 * working OFFSET leaves, "ignored" when they are the rows without it. A `count`
 * that differs from the rows fetched is reported by `countMatchesRows`.
 * Controls: no clause, and `FETCH FIRST` alone.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @contradiction C-042
 */
define(["N/query"], (query) => ({
  run() {
    const ROWS = Array.from({ length: 12 }, (_, index) => index + 1);
    const TWELVE = `(${ROWS.map((n) => `SELECT ${n} AS n FROM DUAL`).join(" UNION ALL ")})`;
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    const result = {};
    /** Pages one query; `skip` and `take` are what the clause asks for. */
    const ask = (clause, params, skip, take = ROWS.length) => {
      const key = `${clause || "control: no clause"}${params ? `, params [${params.join(", ")}]` : ""}`;
      const applied = ROWS.slice(skip, skip + take);
      const ignored = ROWS.slice(0, take);
      const out = {};
      result[key] = out;
      try {
        const options = {
          pageSize: 5,
          query: `SELECT n FROM ${TWELVE} ORDER BY n ${clause}`.trim(),
        };
        if (params) options.params = params;
        const paged = query.runSuiteQLPaged(options);
        out.count = paged.count;
        out.pageRanges = paged.pageRanges.length;
        out.pages = [];
        for (let index = 0; index < paged.pageRanges.length; index++) {
          out.pages.push(
            paged
              .fetch({ index })
              .data.results.map((row) => Number(row.values[0])),
          );
        }
        const rows = out.pages.flat();
        out.countMatchesRows = out.count === rows.length;
        out.reading = "neither";
        if (same(rows, applied)) {
          out.reading = same(applied, ignored) ? "same either way" : "applied";
        } else if (same(rows, ignored)) {
          out.reading = "ignored";
        }
      } catch (e) {
        out.error = `THROWS: ${e.name}: ${e.message}`;
      }
    };

    ask("", undefined, 0);
    ask("FETCH FIRST 7 ROWS ONLY", undefined, 0, 7);
    ask("OFFSET 0 ROWS", undefined, 0);
    ask("OFFSET 3 ROWS", undefined, 3);
    ask("OFFSET 3 ROWS FETCH NEXT 7 ROWS ONLY", undefined, 3, 7);
    ask("OFFSET 20 ROWS", undefined, 20); // Past the last row.
    ask("OFFSET ? ROWS", [0], 0);
    ask("OFFSET ? ROWS", [3], 3);
    ask("OFFSET ? ROWS FETCH NEXT 7 ROWS ONLY", [3], 3, 7);
    return result;
  },
}));
