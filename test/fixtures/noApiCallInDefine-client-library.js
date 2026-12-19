/**
 * @NApiVersion 2.1
 */
// A client-side library (it depends on a client-only module): nothing was verified for
// client scripts, so noModuleScopeApiCalls keeps it.
define(["N/currentRecord", "N/search"], (currentRecord, search) => {
  const names = search.lookupFields({ type: "customer", id: 1, columns: ["entityid"] });
  return { names, current: () => currentRecord.get() };
});
