/**
 * What do the `Date` locale methods return in a 2.1 server script, and are a
 * locale and options honoured? Oracle's date page says
 * `toLocaleDateString()` gives the short format in 2.1 and the long one in
 * 2.0, and that locale and options are ignored in both (C-028; D-09 in
 * docs/research/suitescript-2-0-vs-2-1.md). `toLocaleString` and
 * `toLocaleTimeString` are not on Oracle's page. A fixed UTC instant keeps
 * the output stable; the runner's time zone still shifts the local fields.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @contradiction C-028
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
    // 21 December 2012, 12:00 UTC (Oracle's sample date, with the month fixed).
    const date = new Date(Date.UTC(2012, 11, 21, 12));
    const options = { day: "numeric", month: "long", year: "numeric" };
    for (const method of [
      "toLocaleDateString",
      "toLocaleString",
      "toLocaleTimeString",
    ]) {
      t(`${method}()`, () => date[method]());
      t(`${method}('en-US')`, () => date[method]("en-US"));
      t(`${method}('de-DE', long date options)`, () =>
        date[method]("de-DE", options),
      );
      t(`${method}('en-US', { timeZone: 'UTC' })`, () =>
        date[method]("en-US", { timeZone: "UTC" }),
      );
    }
    t("typeof Intl", () => typeof Intl);
    t(
      "Intl.DateTimeFormat().resolvedOptions().locale",
      () => Intl.DateTimeFormat().resolvedOptions().locale,
    );
    t(
      "Intl.DateTimeFormat().resolvedOptions().timeZone",
      () => Intl.DateTimeFormat().resolvedOptions().timeZone,
    );
    return result;
  },
}));
