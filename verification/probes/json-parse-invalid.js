/**
 * Does `JSON.parse` reject invalid JSON in a 2.1 server script, and with what
 * error? Oracle's 2.0/2.1 differences page says 2.0 accepts a trailing comma
 * and 2.1 throws, and that the SyntaxError text changes (D-03 in
 * docs/research/suitescript-2-0-vs-2-1.md). This settles the 2.1 side; the
 * 2.0 side needs a 2.0 entry point (see engine-tagged-2-0).
 *
 * No rule or contradiction yet: #233 cites it for its D-03 rule.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @tooling
 */
define([], () => ({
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
    for (const text of [
      '{"a": 1}',
      '{"a": 1, }',
      "[1, 2, ]",
      "{'a': 1}",
      "{a: 1}",
      "b",
      "",
      "01",
    ]) {
      t(`JSON.parse(${JSON.stringify(text)})`, () => JSON.parse(text));
    }
    return result;
  },
}));
