/**
 * Does a module function called without one of its required options throw
 * `SSS_MISSING_REQD_ARGUMENT` (#323)? `requireOptions` reports such a call as an
 * error. The type definitions say which options are required; that leaving one out
 * fails is verified for a few functions only (https-request-suitelet,
 * crypto-hmac-algorithms, server-promises-other-modules).
 *
 * For `record.load`, `search.create`, `search.lookupFields` and every function of
 * `N/render`, `N/url` and `N/format` that has a required option: one call with
 * all of them (the control), then one call per required option with only that one
 * left out. A call that is accepted is as much a result as an error: the rule
 * would then report code that works.
 *
 * Every call only reads or formats, and names a made-up record, so none can
 * write, send or delete, or mark a real transaction as printed, even if it
 * succeeds. A control on a made-up id may therefore fail, but on the record, not
 * on an argument. A result is reported by its type, and as text only where every
 * input is made up here.
 *
 * `LIST_CUSTJOB` VIEW is for the calls that name the customer type (the same set
 * as search-createcolumn-string, so no new execution role). The `N/render`
 * functions print transactions this role cannot see, so their controls may end in
 * a permission error.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @permission LIST_CUSTJOB VIEW
 * @rule requireOptions
 */
define(["N/format", "N/record", "N/render", "N/search", "N/url"], (
  format,
  record,
  render,
  search,
  url,
) => ({
  run() {
    const BUDGET_MS = 30000;
    const started = Date.now();
    const result = {};
    // Engine report: docs/verification/automation.md, "Engine report".
    result.engine = {
      graal: typeof Graal,
      guess:
        typeof Object.prototype.toSource === "function"
          ? "2.0"
          : typeof Promise === "function"
            ? "2.1"
            : "unknown",
      promise: typeof Promise,
      toSource: typeof Object.prototype.toSource,
    };

    const NO_SUCH_ID = 999999999;
    const XML =
      '<?xml version="1.0"?><!DOCTYPE pdf PUBLIC "-//big.faceless.org//report" "report-1.1.dtd"><pdf><body>probe</body></pdf>';
    // The function, all its required options, and whether its text may be shown.
    const CALLS = {
      "format.format": [
        (o) => format.format(o),
        { type: format.Type.CURRENCY, value: 1234.5 },
        true,
      ],
      "format.parse": [
        (o) => format.parse(o),
        { type: format.Type.FLOAT, value: "1234.5" },
        true,
      ],
      "record.load": [
        (o) => record.load(o),
        { id: NO_SUCH_ID, type: "customer" },
      ],
      "render.bom": [(o) => render.bom(o), { entityId: NO_SUCH_ID }],
      "render.glImpact": [
        (o) => render.glImpact(o),
        { internalId: NO_SUCH_ID },
      ],
      "render.mergeEmail": [
        (o) => render.mergeEmail(o),
        { templateId: NO_SUCH_ID },
      ],
      "render.packingSlip": [
        (o) => render.packingSlip(o),
        { entityId: NO_SUCH_ID },
      ],
      "render.pickingTicket": [
        (o) => render.pickingTicket(o),
        { entityId: NO_SUCH_ID },
      ],
      "render.statement": [
        (o) => render.statement(o),
        { entityId: NO_SUCH_ID },
      ],
      "render.transaction": [
        (o) => render.transaction(o),
        { entityId: NO_SUCH_ID },
      ],
      "render.xmlToPdf": [(o) => render.xmlToPdf(o), { xmlString: XML }],
      "search.create": [(o) => search.create(o), { type: "customer" }],
      "search.lookupFields": [
        (o) => search.lookupFields(o),
        { columns: ["isinactive"], id: NO_SUCH_ID, type: "customer" },
      ],
      "url.format": [
        (o) => url.format(o),
        { domain: "https://example.com", params: { probe: "1" } },
        true,
      ],
      "url.resolveDomain": [
        (o) => url.resolveDomain(o),
        { hostType: url.HostType.APPLICATION },
      ],
      "url.resolveRecord": [
        (o) => url.resolveRecord(o),
        { recordType: "customer" },
      ],
      "url.resolveScript": [
        (o) => url.resolveScript(o),
        {
          deploymentId: "customdeploy_suitescript_verify_s0",
          scriptId: "customscript_suitescript_verify_sl",
        },
      ],
      "url.resolveTaskLink": [
        (o) => url.resolveTaskLink(o),
        { id: "LIST_CUSTJOB" },
      ],
    };

    const describe = (value, show) => {
      if (value === null || value === undefined || value === "") {
        return `accepted, returned ${value === "" ? "an empty string" : value}`;
      }
      const shown = show ? `: ${String(value).slice(0, 80)}` : "";
      return `accepted, returned a value of type ${typeof value}${shown}`;
    };
    const clean = (text) =>
      String(text)
        .replace(/https?:\/\/[^\s/]+/g, "<host>")
        .replace(/[\w.-]+\.netsuite\.com/gi, "<host>")
        .replace(/\d{5,}/g, "<N>")
        .slice(0, 300);
    const call = (fn, options, show) => {
      if (Date.now() - started > BUDGET_MS) return "SKIPPED: out of time";
      try {
        return describe(fn(options), show);
      } catch (e) {
        return `THROWS: ${e?.name}: ${clean(e?.message)}`;
      }
    };
    for (const [name, [fn, complete, show]] of Object.entries(CALLS)) {
      const out = {
        "all required options (control)": call(fn, complete, show),
      };
      for (const option of Object.keys(complete)) {
        const { [option]: _left, ...rest } = complete;
        out[`without ${option}`] = call(fn, rest, show);
      }
      result[name] = out;
    }
    return result;
  },
}));
