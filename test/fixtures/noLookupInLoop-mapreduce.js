/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 */
// NetSuite calls map and reduce once per key, so a lookup in one is not in a loop.
define(["N/record", "N/search"], (record, search) => ({
  getInputData: () => search.create({ type: "salesorder" }),
  map: (context) => {
    record.load({ type: "salesorder", id: context.key });
    context.write({ key: context.key });
  },
  reduce(context) {
    search.lookupFields({ type: "customer", id: context.key, columns: ["email"] });
    // Reported: one lookup for each value of the key.
    context.values.forEach((id) => record.load({ type: "salesorder", id }));
  },
}));
