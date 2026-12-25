/**
 * How many governance units do `record.load` of a transaction and
 * `search.create` cost? The SAFE guide prices `load` at 10 for a transaction
 * and 5 for another record, and `search.create` at 0 in one place and 5 in
 * another. governance-lookup-fields measured `load` on a customer (5) and on a
 * custom record (2) only (C-037).
 *
 * Read-only. One run takes one record type (`--param type=salesorder`) and
 * measures the remaining usage and the seconds around each call. It picks ten
 * records of the type with SuiteQL and takes the one with the fewest lines. An
 * earlier version found one with an unfiltered `N/search` and timed out, so the
 * only search that runs here is filtered on that one internal id. Controls:
 * `lookupFields` (1), `--param type=customer`, whose load cost 5, and a second
 * load, in case a repeat costs less.
 *
 * TIME. No step starts after 28 s, and no load that would end after 38 s if it
 * took as long as the slowest one; a step left out says so. A call in progress
 * cannot be stopped, so if `--param steps=all` times out, run `create`, `find`,
 * `load` and `search` one by one: that needs no deploy and shows the slow one.
 *
 * It returns units, seconds, a band for the number of lines and masked errors,
 * never an id or a value.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @contradiction C-037
 * @param type ^(salesorder|invoice|journalentry|customer)$
 * @param steps ^(all|create|find|load|search)$
 * @permission TRAN_FIND VIEW
 * @permission TRAN_SALESORD VIEW
 * @permission TRAN_CUSTINVC VIEW
 * @permission TRAN_JOURNAL VIEW
 * @permission LIST_CUSTJOB VIEW
 * @permission LIST_ITEM VIEW
 * @permission LIST_SHIPITEM VIEW
 * @permission LIST_SUBSIDIARY VIEW
 * @permission LIST_LOCATION VIEW
 * @permission LIST_DEPARTMENT VIEW
 * @permission LIST_CLASS VIEW
 * @timeout 45
 */
define(["N/query", "N/record", "N/runtime", "N/search"], (
  query,
  record,
  runtime,
  search,
) => ({
  run({ steps, type }) {
    const started = Date.now();
    const START_MS = 28000;
    const END_MS = 38000;
    const elapsed = () => Date.now() - started;
    const seconds = (ms) => Math.round(ms / 100) / 10;
    const script = runtime.getCurrentScript();
    const result = {};
    const wants = (...names) => steps === "all" || names.includes(steps);
    // A message can name the record or quote a value of it.
    const refusal = (e) =>
      `THROWS: ${e?.name}: ${String(e?.message)
        .replace(/(["'])(.*?)\1/g, "<text>")
        .replace(
          /\bcust(?:body|col|entity|item|record|script)\w+/gi,
          "<custom>",
        )
        .replace(/\d+/g, "<N>")
        .slice(0, 300)}`;

    /** Runs one call, notes its units and seconds, and returns what it gave. */
    const step = (key, fn, expectedMs = 0) => {
      if (elapsed() > START_MS || elapsed() + expectedMs > END_MS) {
        result[key] = `not started, ${seconds(elapsed())} s had passed`;
        return undefined;
      }
      const at = Date.now();
      const before = script.getRemainingUsage();
      const note = {};
      result[key] = note;
      let value;
      try {
        value = fn();
      } catch (e) {
        note.error = refusal(e);
      }
      note.units = before - script.getRemainingUsage();
      note.seconds = seconds(Date.now() - at);
      return value;
    };
    const rows = (sql, params = []) =>
      query.runSuiteQL({ params, query: sql }).asMappedResults();

    if (wants("create")) {
      step("search.create, no filter, never run", () => {
        search.create({ columns: ["internalid"], type });
      });
    }

    if (wants("find", "load", "search")) {
      const code = {
        invoice: "CustInvc",
        journalentry: "Journal",
        salesorder: "SalesOrd",
      }[type];
      const picks =
        step("find ten records (SuiteQL)", () =>
          (code
            ? rows(
                "SELECT t.id AS id FROM transaction t WHERE t.type = ? AND ROWNUM <= 10",
                [code],
              )
            : rows("SELECT c.id AS id FROM customer c WHERE ROWNUM <= 10")
          ).map((row) => row.id),
        ) ?? [];
      result["records found"] = picks.length;
      let id = picks[0];
      if (code && picks.length > 0) {
        const [fewest] =
          step("count their lines (SuiteQL)", () =>
            rows(
              `SELECT tl.transaction AS id, COUNT(*) AS n FROM transactionline tl WHERE tl.transaction IN (${picks.map(() => "?").join(", ")}) GROUP BY tl.transaction`,
              picks,
            ).sort((a, b) => Number(a.n) - Number(b.n)),
          ) ?? [];
        if (fewest) {
          id = fewest.id;
          const n = Number(fewest.n);
          result["lines of the one used"] =
            n <= 20 ? "20 or fewer" : n <= 200 ? "21 to 200" : "over 200";
        }
      }

      if (id !== undefined && wants("load")) {
        let slowest = 0;
        for (const [key, options] of [
          ["record.load", {}],
          ["record.load, again", {}],
          ["record.load, dynamic", { isDynamic: true }],
        ]) {
          const at = Date.now();
          step(
            key,
            () => {
              record.load({ id, type, ...options });
            },
            slowest,
          );
          slowest = Math.max(slowest, Date.now() - at);
        }
      }

      if (id !== undefined && wants("search")) {
        step("search.lookupFields (control)", () => {
          search.lookupFields({ columns: ["internalid"], id, type });
        });
        const created = step("search.create, filtered on one id", () =>
          search.create({
            columns: ["internalid"],
            filters: [["internalid", "anyof", id]],
            type,
          }),
        );
        const set =
          created && step("run() of that search", () => created.run());
        if (set) {
          const found = step("getRange() of one row", () =>
            set.getRange({ end: 1, start: 0 }),
          );
          result["the search found it"] = found?.length === 1;
        }
      }
    }
    result.seconds = seconds(elapsed());
    return result;
  },
}));
