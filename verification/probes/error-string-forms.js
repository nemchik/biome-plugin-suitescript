/**
 * Does the string form of a caught error carry its stack in a RESTlet, as it
 * does in a Suitelet (suitelet-write-error)? `noStackInResponse` reports
 * `String(e)`, `${e}` and `"..." + e` when they are written to a response, but
 * not when a RESTlet entry point returns them, because that was unverified. Only
 * `String(e)` was run in the Suitelet, so all three are run here, with
 * `e.toString()`, on two platform errors, one made with `error.create` and two
 * native errors.
 *
 * Output is shapes only: lengths, key names and whether a stack is there, never
 * the text, which names script files.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @rule noStackInResponse
 */
define(["N/error", "N/query", "N/search"], (error, query, search) => ({
  run() {
    const result = {};
    const t = (key, fn) => {
      try {
        result[key] = fn();
      } catch (e) {
        result[key] = `THROWS: ${e?.name}: ${e?.message}`;
      }
    };
    // Engine report: docs/verification/automation.md, "Engine report".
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
    const FORMS = {
      // biome-ignore lint/style/useTemplate: the `+` form is what is tested.
      "'' + e": (e) => "" + e,
      "`${e}`": (e) => `${e}`,
      "e.toString()": (e) => e.toString(),
      "String(e)": (e) => String(e),
    };
    const shape = (text) => {
      if (typeof text !== "string") return `not a string: ${typeof text}`;
      const out = {
        length: text.length,
        "names a script file": /\.js\b/.test(text),
      };
      try {
        const parsed = JSON.parse(text);
        out.json =
          parsed && typeof parsed === "object"
            ? Object.keys(parsed).sort()
            : typeof parsed;
        out["has a stack"] = Boolean(
          parsed?.stack?.length || parsed?.cause?.stackTrace,
        );
      } catch (_e) {
        out.json = "not JSON";
        out["has a stack"] = /\n\s*at /.test(text);
      }
      return out;
    };
    /** Catches what `fn` throws and describes each string form of it. */
    const describe = (fn) => {
      let caught;
      let threw = false;
      try {
        fn();
      } catch (e) {
        caught = e;
        threw = true;
      }
      if (!threw) return "nothing was thrown";
      const out = { name: caught?.name };
      for (const [form, toText] of Object.entries(FORMS)) {
        try {
          out[form] = shape(toText(caught));
        } catch (e) {
          out[form] = `THROWS: ${e?.name}: ${e?.message}`;
        }
      }
      return out;
    };
    t("platform error from search.create", () =>
      describe(() =>
        search.create({ type: "customrecord_ssv_probe_missing_type" }),
      ),
    );
    t("platform error from query.runSuiteQL", () =>
      describe(() =>
        query.runSuiteQL({ query: "SELECT nothing FROM no_such_table" }),
      ),
    );
    t("error.create", () =>
      describe(() => {
        throw error.create({ message: "m", name: "SSV_PROBE" });
      }),
    );
    t("new Error", () =>
      describe(() => {
        throw new Error("m");
      }),
    );
    t("TypeError from the engine", () =>
      describe(() => {
        const nothing = null;
        return nothing.x;
      }),
    );
    return result;
  },
}));
