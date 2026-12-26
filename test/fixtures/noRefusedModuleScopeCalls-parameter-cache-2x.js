/**
 * @NApiVersion 2.x
 * @NScriptType UserEventScript
 */
// Reported whatever the version, as the governed calls are: NetSuite refuses API use while it
// creates a 2.0 script's record too (unrunnable-entry-scripts, sixth round).
define(["N/cache", "N/runtime"], function (cache, runtime) {
  var store = cache.getCache({ name: "a" });
  var flag = runtime.getCurrentScript().getParameter({ name: "custscript_a" });
  function beforeLoad() {
    return [store, flag];
  }
  return { beforeLoad: beforeLoad };
});
