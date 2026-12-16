/**
 * What does `record.setValue` store for a number with trailing zeros in a 2.1
 * server script? Oracle's 2.0/2.1 differences page says `616.00` is stored as
 * a double (`616.0`) in 2.0 and as an integer (`616`) in 2.1 (D-10 in
 * docs/research/suitescript-2-0-vs-2-1.md). `616.00` and `616` are the same
 * JavaScript number, so the difference can only show where NetSuite turns
 * the number into text: the scratch record's `name` field, read back with
 * `getValue` and, as a separate case, `getText`.
 *
 * It writes nothing: the record is created in memory and never saved. It is a
 * writing probe only because `record.create` needs the scratch record type's
 * permission, which only a writing probe holds (package guide, The scratch
 * area).
 *
 * No rule or contradiction yet: the D-10 rule in #233's probe-blocked part
 * cites it.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @tooling
 */
define(["N/record"], (record) => ({
  run(_params, context) {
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
    let rec;
    t("record.create (not saved)", () => {
      rec = record.create({ type: context.scratch.recordType });
      return "ok";
    });
    if (!rec) return result;
    for (const [label, value] of [
      ["616.00", 616.0],
      ["616.01", 616.01],
      ["616.10", 616.1],
      ["'616.00' (a string)", "616.00"],
    ]) {
      t(`name set to ${label}: getValue`, () => {
        rec.setValue({ fieldId: "name", value });
        const stored = rec.getValue({ fieldId: "name" });
        return { getValue: stored, typeofGetValue: typeof stored };
      });
      // In standard mode getText after setValue threw SSS_INVALID_API_USAGE
      // at 2026.2 (#228), so it has its own case.
      t(`name set to ${label}: getText`, () =>
        rec.getText({ fieldId: "name" }),
      );
    }
    return result;
  },
}));
