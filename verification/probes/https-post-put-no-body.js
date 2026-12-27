/**
 * Do `https.post` and `https.put` refuse a call without `body` when the host can be
 * reached (C-064)? The type definitions and Oracle's pages require it, and both name
 * `SSS_MISSING_REQD_ARGUMENT` when it is missing. In https-post-no-body the host did
 * not resolve, so a check made after the host lookup would not have shown.
 *
 * THIS PROBE SENDS REQUESTS OUTSIDE NETSUITE, and only when asked:
 *
 * - `--param send=none` sends nothing. It runs only the calls without `url`.
 * - `--param send=plain` sends four requests: `https.post` and `https.put`, each with
 *   a body and without.
 * - `--param send=promise` sends four: the same with `https.post.promise` and
 *   `https.put.promise`.
 *
 * They all go to https://example.com/, a host reserved for examples, with no header of
 * ours and no account data, only the body `probe=1` where there is one. The answer is
 * reported as its status code or its error, never its body. Any status code means that
 * NetSuite did not refuse the call, whatever the code: the host may well refuse a POST
 * or a PUT.
 *
 * Controls: each call with a body, which shows that the host can be reached, and each
 * of the four functions without `url`, which cannot send anything and shows what a
 * missing argument looks like. `reading` starts with INCONCLUSIVE when a call without a
 * body fails and its control did too, or when the error is not about a missing argument.
 *
 * A request that hangs can lose the whole run: the result is sent once, at the end, the
 * host gives up after about 45 seconds, and the budget only stops the next request from
 * starting. A server script has no `setTimeout` to race a request against
 * (server-globals-browser-node). A run that times out may have sent its requests, and
 * a rerun sends them again.
 *
 * `@writes` because the package classes `N/https` as a writing module; the requests
 * leave nothing behind.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @param send ^(none|plain|promise)$
 * @contradiction C-064
 * @rule requireOptions
 */
define(["N/https"], (https) => ({
  async run({ send }) {
    const BUDGET_MS = 25000;
    const started = Date.now();
    const TARGET = "https://example.com/";
    const BODY = "probe=1";
    const FUNCTIONS = {
      plain: {
        "https.post": (options) => https.post(options),
        "https.put": (options) => https.put(options),
      },
      promise: {
        "https.post.promise": (options) => https.post.promise(options),
        "https.put.promise": (options) => https.put.promise(options),
      },
    };
    const attempt = async (call, options) => {
      if (Date.now() - started > BUDGET_MS) return "SKIPPED: out of time";
      try {
        const response = await call(options);
        return typeof response?.code === "number"
          ? `status ${response.code}`
          : `no status code, a value of type ${typeof response}`;
      } catch (e) {
        return `THROWS: ${e?.name}: ${String(e?.message).slice(0, 300)}`;
      }
    };
    const read = (without, control) => {
      if (without.startsWith("status")) return "not refused: the host answered";
      if (without.startsWith("THROWS: SSS_MISSING_REQD_ARGUMENT")) {
        return "refused: a missing argument";
      }
      return control.startsWith("status")
        ? "INCONCLUSIVE, no answer, and no error about a missing argument"
        : "INCONCLUSIVE, the control got no answer either";
    };
    const result = {
      // Engine report: docs/verification/automation.md, "Engine report".
      engine: {
        graal: typeof Graal,
        guess:
          typeof Object.prototype.toSource === "function"
            ? "2.0"
            : typeof Promise === "function"
              ? "2.1"
              : "unknown",
        promise: typeof Promise,
        toSource: typeof Object.prototype.toSource,
      },
      send,
    };
    const all = { ...FUNCTIONS.plain, ...FUNCTIONS.promise };
    for (const [name, call] of Object.entries(all)) {
      result[name] = {
        "without url (control)": await attempt(call, { body: BODY }),
      };
    }
    for (const [name, call] of Object.entries(FUNCTIONS[send] ?? {})) {
      const out = result[name];
      const control = await attempt(call, { body: BODY, url: TARGET });
      const without = await attempt(call, { url: TARGET });
      out["with a body (control)"] = control;
      out["without body"] = without;
      out.reading = read(without, control);
    }
    return result;
  },
}));
