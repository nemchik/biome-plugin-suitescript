/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// The object of a `with` can have a property named `search`, so the call may not be N/search's.
define(["N/search", "./lib"], function (search, lib) {
  with (lib) {
    search.create({ type: "customer" }); // may not run
  }
  return { onRequest: function () {} };
});
