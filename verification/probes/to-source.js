/**
 * Does `toSource()` exist in a 2.1 server script? Oracle's 2.0/2.1 differences
 * page says it throws in 2.1 ("not a valid function"; D-08 in
 * docs/research/suitescript-2-0-vs-2-1.md).
 *
 * No rule or contradiction yet: #233 cites it for its D-08 rule.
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
    t(
      "typeof Object.prototype.toSource",
      () => typeof Object.prototype.toSource,
    );
    t(
      "typeof Function.prototype.toSource",
      () => typeof Function.prototype.toSource,
    );
    t("typeof Array.prototype.toSource", () => typeof Array.prototype.toSource);
    t("({ a: 1 }).toSource()", () => ({ a: 1 }).toSource());
    t("[1, 2].toSource()", () => [1, 2].toSource());
    return result;
  },
}));
