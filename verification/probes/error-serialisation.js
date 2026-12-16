/**
 * What does `JSON.stringify` keep of an error in a 2.1 server script, and does
 * the serialised text carry the stack? `noStackInResponse` reports a
 * serialised error (`JSON.stringify(e)` or the bare error) written to a
 * response only if it carries the stack (spec #192, user story 83). Oracle's
 * 2.0/2.1 differences page says 2.1 drops `message` from a native `Error`
 * created with an argument and keeps one assigned afterwards (D-02 in
 * docs/research/suitescript-2-0-vs-2-1.md). The type definitions repository
 * described a `SuiteScriptError`'s shape (it has `toJSON`) but not what it
 * serialises to (notes from #224).
 *
 * Output is shapes only: key names, types and counts, never the stack text,
 * which can name script files.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @rule noStackInResponse
 */
define(["N/error", "N/query", "N/record"], (error, query, record) => ({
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
    const caught = (fn) => {
      try {
        fn();
      } catch (e) {
        return e;
      }
      return undefined;
    };
    const stackShape = (stack) => {
      if (stack === undefined) return "absent";
      if (Array.isArray(stack)) {
        return {
          isArray: true,
          length: stack.length,
          lines: stack.join("\n").split("\n").length,
        };
      }
      if (typeof stack === "string") {
        return { lines: stack.split("\n").length, typeof: "string" };
      }
      return { typeof: typeof stack };
    };
    // What JSON.stringify keeps, without the values.
    const serialised = (e) => {
      const text = JSON.stringify(e);
      if (text === undefined) return { text: "undefined" };
      const parsed = JSON.parse(text);
      if (parsed === null || typeof parsed !== "object") {
        return { typeof: typeof parsed };
      }
      return {
        keys: Object.keys(parsed).sort(),
        messageKept: typeof parsed.message === "string",
        stack: stackShape(parsed.stack),
        stackInCause:
          parsed.cause !== null &&
          typeof parsed.cause === "object" &&
          ("stack" in parsed.cause || "stackTrace" in parsed.cause),
      };
    };
    const describe = (e) => ({
      hasToJSON: typeof e?.toJSON === "function",
      instanceOfError: e instanceof Error,
      name: e?.name,
      ownStack: stackShape(e?.stack),
      serialised: serialised(e),
      serialisedInAnObject: serialised({ error: e }).keys,
      type: e?.type,
    });

    t("new Error('m')", () => describe(new Error("m")));
    t("new Error() then message assigned", () => {
      const e = new Error();
      e.message = "m";
      return describe(e);
    });
    t("TypeError from the engine", () =>
      describe(
        caught(() => {
          const nothing = null;
          return nothing.x;
        }),
      ),
    );
    t("error.create", () =>
      describe(error.create({ message: "m", name: "SSV_PROBE" })),
    );
    t("SuiteScriptError from query.runSuiteQL", () =>
      describe(
        caught(() =>
          query.runSuiteQL({ query: "SELECT nothing FROM no_such_table" }),
        ),
      ),
    );
    t("SuiteScriptError from record.load", () =>
      describe(caught(() => record.load({ id: 0, type: "no_such_type" }))),
    );
    return result;
  },
}));
