/**
 * Does an `N/record` promise API resolve in a 2.1 server script? Oracle's
 * 2.0/2.1 differences page says server-side promises work only in `N/dataStore`,
 * `N/http`, `N/https`, `N/llm`, `N/query`, `N/search` and `N/transaction`, and
 * that other modules' promise APIs result in an error. server-promises showed
 * `record.create.promise` and `record.load.promise` rejecting with
 * `INSUFFICIENT_PERMISSION` under the runner's role, so it could not show
 * whether one resolves. This runs the whole life of a scratch record through
 * the promise APIs: `record.create.promise`, then `save.promise` on the record
 * it resolves to, `record.load.promise` of the saved id and
 * `record.delete.promise`. Each step reports whether the call threw
 * synchronously, or whether its Promise resolved or rejected; a step that fails
 * ends the chain (a saved record is still deleted). The record is named with the
 * run's prefix, so the host's cleanup removes it if the delete fails.
 *
 * A writing probe because it saves a record; the scratch record type's
 * permission comes with `@writes`, so it declares no other. It returns plain
 * values only: never a record, an id or a field value beyond whether the name
 * read back matched.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @rule noServerPromiseUnsupported
 */
define(["N/record"], (record) => ({
  async run(_params, context) {
    const type = context.scratch.recordType;
    const result = {};
    try {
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
    } catch (e) {
      result.engine = `THROWS: ${e.name}: ${e.message}`;
    }
    // Runs one promise call and records how it ended. Gives `{ ok, value }`;
    // `value` is used by the next step and never returned.
    const step = async (key, start, describe) => {
      let promise;
      try {
        promise = start();
      } catch (e) {
        result[key] = `THROWS: ${e.name}: ${e.message}`;
        return { ok: false };
      }
      if (!promise || typeof promise.then !== "function") {
        result[key] = `returned ${typeof promise}, not a Promise`;
        return { ok: false };
      }
      try {
        const value = await promise;
        result[key] = { resolved: describe(value) };
        return { ok: true, value };
      } catch (e) {
        result[key] = `REJECTS: ${e?.name}: ${e?.message}`;
        return { ok: false };
      }
    };

    const name = `${context.scratch.prefix}promise`;
    const created = await step(
      "record.create.promise",
      () => record.create.promise({ type }),
      (rec) => `getValue is ${typeof rec?.getValue}`,
    );
    if (!created.ok) return result;
    const rec = created.value;
    try {
      rec.setValue({ fieldId: "name", value: name });
      result["setValue name"] = "ok";
    } catch (e) {
      result["setValue name"] = `THROWS: ${e.name}: ${e.message}`;
      return result;
    }
    const saved = await step(
      "rec.save.promise",
      () => rec.save.promise(),
      (id) => `an id of type ${typeof id}`,
    );
    if (!saved.ok) return result;
    const id = saved.value;
    await step(
      "record.load.promise",
      () => record.load.promise({ id, type }),
      (loaded) =>
        `name read back matches: ${loaded?.getValue({ fieldId: "name" }) === name}`,
    );
    await step(
      "record.delete.promise",
      () => record.delete.promise({ id, type }),
      (deleted) => `deleted id matches: ${String(deleted) === String(id)}`,
    );
    return result;
  },
}));
