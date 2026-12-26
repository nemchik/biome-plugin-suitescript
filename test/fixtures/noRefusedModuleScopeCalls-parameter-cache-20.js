/**
 * @NApiVersion 2.0
 * @NScriptType UserEventScript
 */
// NetSuite refuses a new 2.0 Suitelet for getCache() here, not for getParameter()
// (module-scope-parameter-and-cache-2-0): that line is noModuleScopeInit's.
define(["N/cache", "N/runtime"], function (cache, runtime) {
  var store = cache.getCache({ name: "a" });
  var flag = runtime.getCurrentScript().getParameter({ name: "custscript_a" });
  function beforeLoad() {
    return [store, flag];
  }
  return { beforeLoad: beforeLoad };
});
