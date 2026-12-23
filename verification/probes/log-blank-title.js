/**
 * What does each log method store for a blank title, in each call form?
 * log-title-length tested an empty, `null`, `undefined` and left-out title with
 * `log.audit({ ... })` in a RESTlet only; `requireLogTitle` reports the same for
 * `debug`, `error` and `emergency`, and for the positional form
 * `log.audit("", details)`, and assumes they behave alike. This runs every
 * method with every form in a Suitelet, so `audit` here also compares the two
 * script types. "No title, second argument" is `log.audit({ details }, "x")`,
 * which the rule words differently.
 *
 * Each case writes one row whose details name it, then the probe reads the
 * execution log (`scriptnote`) back by a marker unique to the run. Each method's
 * batch writes a titled control first and last: a missing row counts as "not
 * stored" only when both controls were read, and is "inconclusive" otherwise. A
 * row that names no case is listed under `rowsWithoutCase`, never dropped.
 *
 * A blank title with no details at all (`log.audit("")`) is not here: nothing in
 * its row could identify it. The probe prints only its own titles and details.
 * It declares SuiteScript (`ADMI_CUSTOMSCRIPT`), which reading `scriptnote`
 * needs.
 *
 * @NApiVersion 2.1
 * @scriptType Suitelet
 * @permission ADMI_CUSTOMSCRIPT VIEW
 * @rule requireLogTitle
 * @contradiction C-050
 */
define(["N/log", "N/query"], (log, query) => ({
  run() {
    const result = {};
    const started = Date.now();
    const marker = `ssvblank${started.toString(36)}${Math.random().toString(36).slice(2, 8)}`;
    const FORMS = {
      "control first": (write, details) =>
        write({ details, title: "ssv control" }),
      // Last, so a row still missing after it was read is missing for good.
      "control last": (write, details) =>
        write("ssv control positional", details),
      "options, empty title": (write, details) => write({ details, title: "" }),
      "options, no title": (write, details) => write({ details }),
      "options, no title, second argument": (write, details) =>
        write({ details }, "ssv second"),
      "options, null title": (write, details) =>
        write({ details, title: null }),
      "options, undefined title": (write, details) =>
        write({ details, title: undefined }),
      "positional, empty title": (write, details) => write("", details),
      "positional, null title": (write, details) => write(null, details),
      "positional, undefined title": (write, details) =>
        write(undefined, details),
    };
    const sleep = (ms) => {
      const until = Date.now() + ms;
      while (Date.now() < until);
    };
    const clean = (text) =>
      typeof text === "string"
        ? text.replaceAll(marker, "<marker>").slice(0, 160)
        : text === null || text === undefined
          ? "empty"
          : `not text: ${typeof text}`;
    const read = (method) => {
      const like = `'%${marker} ${method} %'`;
      const byCase = {};
      const rows = query
        .runSuiteQL({
          query: `SELECT sn.type AS t, sn.title AS title, sn.detail AS detail FROM scriptnote sn WHERE sn.title LIKE ${like} OR sn.detail LIKE ${like}`,
        })
        .asMappedResults();
      for (const row of rows) {
        const id =
          /case\[(.+?)\]/.exec(`${row.detail ?? ""} ${row.title ?? ""}`)?.[1] ??
          "no case found";
        if (!byCase[id]) byCase[id] = [];
        byCase[id].push(row);
      }
      return byCase;
    };
    const runMethod = (method, deadline) => {
      const ids = Object.keys(FORMS);
      const sent = {};
      const calls = {};
      for (const id of ids) {
        sent[id] = `${marker} ${method} case[${id}]`;
        try {
          FORMS[id]((...args) => log[method](...args), sent[id]);
          calls[id] = "returned";
        } catch (e) {
          calls[id] = `THROWS: ${e?.name}: ${clean(e?.message)}`;
        }
      }
      let rows = {};
      let readError;
      // Rows can arrive late: read until each returned call has one or time is up.
      for (;;) {
        try {
          rows = read(method);
          readError = undefined;
        } catch (e) {
          readError = `THROWS: ${e?.name}: ${clean(e?.message)}`;
        }
        const waiting = ids.some((id) => calls[id] === "returned" && !rows[id]);
        if (!waiting || Date.now() + 1500 > deadline) break;
        sleep(1500);
      }
      const controlsRead = Boolean(
        rows["control first"] && rows["control last"],
      );
      const out = { cases: {}, controlsRead };
      if (readError) out.lastReadError = readError;
      for (const id of ids) {
        const found = rows[id] ?? [];
        out.cases[id] =
          found.length > 0
            ? found.map((row) => ({
                details:
                  row.detail === sent[id] ? "as sent" : clean(row.detail),
                title: clean(row.title),
                type: row.t,
              }))
            : calls[id] !== "returned"
              ? `refused: ${calls[id]}`
              : controlsRead
                ? "not stored, though the call returned and both controls were read"
                : "inconclusive: a control was not readable either";
      }
      out.rowsWithoutCase = Object.entries(rows)
        .filter(([id]) => !ids.includes(id))
        .flatMap(([, found]) =>
          found.map((row) => ({
            details: clean(row.detail),
            title: clean(row.title),
            type: row.t,
          })),
        );
      return out;
    };
    // The slot gives the probe about 45 seconds, so the four methods share 32.
    ["audit", "debug", "error", "emergency"].forEach((method, index) => {
      try {
        result[method] = runMethod(method, started + (index + 1) * 8000);
      } catch (e) {
        result[method] = `THROWS: ${e?.name}: ${clean(e?.message)}`;
      }
    });
    return result;
  },
}));
