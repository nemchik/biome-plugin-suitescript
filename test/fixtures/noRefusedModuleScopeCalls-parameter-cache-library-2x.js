/**
 * @NApiVersion 2.x
 */
// A library runs on the engine of the script that loads it, not its own tag, so both calls are
// reported, as a record.Type read is.
define(["N/cache", "N/runtime"], function (cache, runtime) {
  var store = cache.getCache({ name: "a" });
  var flag = runtime.getCurrentScript().getParameter({ name: "custscript_a" });
  return { store: store, flag: flag };
});
