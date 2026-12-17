/**
 * Does `query.runSuiteQLPaged` return duplicate or missing rows without a
 * unique ORDER BY? Oracle's `query.runSuiteQLPaged` page: "You must specify a
 * sorting order in the query definition when using this method to avoid
 * duplicate or missing results."
 *
 * Read-only, on customers (LIST_CUSTJOB VIEW, the same set as
 * search-createcolumn-string, so no new execution role). It reads the lowest
 * customer ids sorted (`FETCH FIRST`, verified in suiteql-syntax), keeps the
 * first `ROWS` as the reference set, and pages queries bounded to that set
 * with a small page size, several passes per variant: no ORDER BY, DISTINCT with no ORDER BY, a non-unique ORDER BY
 * (`isinactive`, all ties) and a unique ORDER BY (`id`, the control). Each pass
 * is compared with the reference set: duplicates, missing and extra rows, and
 * whether its order matches the first pass of its variant. It returns counts
 * and booleans only, never an id. A time budget skips the passes left when
 * the slot's 45 seconds run short.
 *
 * "Not reproduced" (no duplicate or missing row in any pass) is a valid
 * result: Oracle's claim is that it can happen, not that it always does.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @rule requireOrderByForPagedSuiteQL
 * @permission LIST_CUSTJOB VIEW
 */
define(["N/query", "N/runtime"], (query, runtime) => ({
  run() {
    const ROWS = 150;
    const PAGE_SIZE = 10;
    const BUDGET_MS = 33000;
    const started = Date.now();
    const script = runtime.getCurrentScript();
    const result = { pageSize: PAGE_SIZE };

    let reference;
    try {
      const all = query
        .runSuiteQL({
          query: `SELECT c.id AS id FROM customer c ORDER BY c.id FETCH FIRST ${ROWS + 1} ROWS ONLY`,
        })
        .asMappedResults()
        .map((r) => String(r.id));
      reference = all.slice(0, ROWS);
      result.referenceRows = reference.length;
      result.referenceCapped = all.length > ROWS;
    } catch (e) {
      result.reference = `THROWS: ${e.name}: ${e.message}`;
      return result;
    }
    if (reference.length < PAGE_SIZE * 2) {
      result.note = "fewer customers than two pages: nothing to compare";
      return result;
    }
    const bound = reference[reference.length - 1];
    const refSet = new Set(reference);

    const where = "WHERE c.id <= ?";
    const variants = {
      distinctNoOrderBy: `SELECT DISTINCT c.id AS id, c.isinactive AS ia FROM customer c ${where}`,
      nonUniqueOrderBy: `SELECT c.id AS id FROM customer c ${where} ORDER BY c.isinactive`,
      noOrderBy: `SELECT c.id AS id FROM customer c ${where}`,
      uniqueOrderBy: `SELECT c.id AS id FROM customer c ${where} ORDER BY c.id`,
    };
    const plan = [
      "noOrderBy",
      "nonUniqueOrderBy",
      "uniqueOrderBy",
      "distinctNoOrderBy",
      "noOrderBy",
      "nonUniqueOrderBy",
      "noOrderBy",
      "distinctNoOrderBy",
      "uniqueOrderBy",
      "nonUniqueOrderBy",
    ];

    const firstOrder = {};
    const passes = [];
    for (const variant of plan) {
      if (Date.now() - started > BUDGET_MS) {
        passes.push({ skipped: "time budget", variant });
        continue;
      }
      const pass = { variant };
      const unitsBefore = script.getRemainingUsage();
      const passStart = Date.now();
      try {
        const paged = query.runSuiteQLPaged({
          pageSize: PAGE_SIZE,
          params: [bound],
          query: variants[variant],
        });
        pass.count = paged.count;
        pass.pages = paged.pageRanges.length;
        const ids = [];
        for (let index = 0; index < paged.pageRanges.length; index++) {
          const page = paged.fetch({ index });
          for (const row of page.data.results) ids.push(String(row.values[0]));
        }
        const seen = new Set();
        let duplicates = 0;
        for (const id of ids) {
          if (seen.has(id)) duplicates++;
          seen.add(id);
        }
        pass.rows = ids.length;
        pass.duplicates = duplicates;
        pass.missing = reference.filter((id) => !seen.has(id)).length;
        pass.extra = [...seen].filter((id) => !refSet.has(id)).length;
        const order = ids.join(",");
        if (firstOrder[variant] === undefined) {
          firstOrder[variant] = order;
          pass.sameOrderAsFirstPass = "first pass";
        } else {
          pass.sameOrderAsFirstPass = order === firstOrder[variant];
        }
        pass.sameOrderAsReference = order === reference.join(",");
      } catch (e) {
        pass.error = `THROWS: ${e.name}: ${e.message}`;
      }
      pass.ms = Date.now() - passStart;
      pass.units = unitsBefore - script.getRemainingUsage();
      passes.push(pass);
    }
    result.passes = passes;

    const ran = passes.filter((p) => p.rows !== undefined);
    result.summary = {
      passesRun: ran.length,
      passesWithDuplicates: ran.filter((p) => p.duplicates > 0).length,
      passesWithMissing: ran.filter((p) => p.missing > 0).length,
      reproduced: ran.some((p) => p.duplicates > 0 || p.missing > 0),
    };
    result.ms = Date.now() - started;
    return result;
  },
}));
