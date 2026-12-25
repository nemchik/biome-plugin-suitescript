/**
 * How many governance units do `record.load` of a transaction and
 * `search.create` cost? The SAFE guide prices `load` at 10 for a transaction
 * and 5 for another record, and `search.create` at 0 in one place and 5 in
 * another. governance-lookup-fields measured `load` on a customer (5) and on a
 * custom record (2) only (C-037).
 *
 * Read-only. It finds one customer, one sales order and one invoice with a
 * search each, and measures the remaining usage around each call. Controls:
 * `lookupFields` (1) and the customer load (5), both measured before, and a
 * second load of the same record, in case a repeat costs less. It returns unit
 * counts, and whether a record was found, never an id or a value.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @contradiction C-037
 * @permission LIST_CUSTJOB VIEW
 * @permission TRAN_FIND VIEW
 * @permission TRAN_SALESORD VIEW
 * @permission TRAN_CUSTINVC VIEW
 */
define(["N/record", "N/runtime", "N/search"], (record, runtime, search) => ({
  run() {
    const script = runtime.getCurrentScript();
    const result = {};
    for (const type of ["customer", "salesorder", "invoice"]) {
      const units = {};
      result[type] = units;
      /** Runs one call, notes its cost and returns what it gave. */
      const cost = (key, fn) => {
        const before = script.getRemainingUsage();
        try {
          const value = fn();
          units[key] = before - script.getRemainingUsage();
          return value;
        } catch (e) {
          // A message can name the record it failed on.
          units[key] =
            `THROWS: ${e.name}: ${String(e.message).replace(/\d+/g, "<N>")}`;
          return undefined;
        }
      };
      const created = cost("search.create", () =>
        search.create({ columns: ["internalid"], type }),
      );
      const found = cost("run and getRange, one row", () =>
        created.run().getRange({ end: 1, start: 0 }),
      );
      const id = found?.[0]?.id;
      units.found = Boolean(id);
      if (!id) continue;
      cost("search.lookupFields (control)", () =>
        search.lookupFields({ columns: ["internalid"], id, type }),
      );
      cost("record.load", () => record.load({ id, type }));
      cost("record.load, again", () => record.load({ id, type }));
      cost("record.load, dynamic", () =>
        record.load({ id, isDynamic: true, type }),
      );
    }
    return result;
  },
}));
