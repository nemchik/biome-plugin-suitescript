/**
 * @NApiVersion 2.1
 */
// A library: its module scope runs when NetSuite creates the record of any entry
// script that lists it as a dependency (unrunnable-entry-scripts, first and fourth rounds).
define(["N/record", "N/runtime"], (record, runtime) => {
  const draft = record.create({ type: "customer" });
  const script = runtime.getCurrentScript(); // works
  const TYPES = { so: record.Type.SALES_ORDER };
  const make = () => record.create({ type: "customer" }); // runs only when called
  return { draft, script, TYPES, make };
});
