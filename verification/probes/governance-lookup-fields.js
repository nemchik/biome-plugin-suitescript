/**
 * How many governance units do `search.lookupFields`, `record.load` and
 * `record.submitFields` cost? The SAFE guide and Oracle's `search.lookupFields`
 * page say lookupFields costs 1 unit and the upgrade skill's breaking-changes
 * reference says 5; the SAFE guide says `record.load` and `submitFields` cost
 * 2 on a custom record and 5 on a non-transaction record, and the upgrade
 * skill says 10 for each (C-037).
 *
 * On a customer it only reads: it finds the first customer with a search and
 * measures lookupFields and load. On a custom record it writes, so it is a
 * writing probe (#234): it saves a scratch record named with the run's
 * prefix, measures submitFields, lookupFields and load on it, and deletes it
 * (the host's cleanup removes it if the delete fails). It measures the
 * remaining usage around each call and returns unit counts only, never an id
 * or a value.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @contradiction C-037
 * @rule preferLookupFields
 * @rule preferSubmitFields
 * @permission LIST_CUSTJOB VIEW
 */
define(["N/record", "N/runtime", "N/search"], (record, runtime, search) => ({
  run(_params, context) {
    const result = {};
    const script = runtime.getCurrentScript();
    const cost = (key, fn) => {
      const before = script.getRemainingUsage();
      try {
        fn();
        result[key] = before - script.getRemainingUsage();
      } catch (e) {
        result[key] = `THROWS: ${e.name}: ${e.message}`;
      }
    };

    // A customer (non-transaction record): read only.
    let id;
    try {
      const rows = search
        .create({ columns: ["internalid"], type: "customer" })
        .run()
        .getRange({ end: 1, start: 0 });
      id = rows[0]?.id;
      if (!id) result.search = "no customer found";
    } catch (e) {
      result.search = `THROWS: ${e.name}: ${e.message}`;
    }
    if (id) {
      cost("search.lookupFields on a customer", () =>
        search.lookupFields({ columns: ["entityid"], id, type: "customer" }),
      );
      cost("record.load on a customer", () =>
        record.load({ id, type: "customer" }),
      );
    }

    // A custom record: the scratch record type.
    const type = context.scratch.recordType;
    let scratchId;
    cost("record.create and save of a scratch record", () => {
      const rec = record.create({ type });
      rec.setValue({ fieldId: "name", value: `${context.scratch.prefix}gov` });
      scratchId = rec.save();
    });
    if (!scratchId) return result;
    cost("record.submitFields on a scratch record", () =>
      record.submitFields({
        id: scratchId,
        type,
        values: { name: `${context.scratch.prefix}gov-submitted` },
      }),
    );
    cost("search.lookupFields on a scratch record", () =>
      search.lookupFields({ columns: ["name"], id: scratchId, type }),
    );
    cost("record.load on a scratch record", () =>
      record.load({ id: scratchId, type }),
    );
    cost("record.delete of the scratch record", () =>
      record.delete({ id: scratchId, type }),
    );
    return result;
  },
}));
