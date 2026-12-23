/**
 * @NApiVersion 2.1
 */
// A client-side library is a library too: a client script that lists one with a
// module-scope call was refused (unrunnable-entry-scripts, sixth round).
define(["N/currentRecord", "N/search"], (currentRecord, search) => {
  const names = search.lookupFields({ type: "customer", id: 1, columns: ["entityid"] });
  return { names, current: () => currentRecord.get() };
});
