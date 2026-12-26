/**
 * @NScriptType UserEventScript
 */
// No version says that getParameter() is refused, so only getCache() is reported, as for a
// record.Type read.
define(["N/cache", "N/runtime"], function (cache, runtime) {
  var store = cache.getCache({ name: "a" });
  var flag = runtime.getCurrentScript().getParameter({ name: "custscript_a" });
  function beforeLoad() {
    return [store, flag];
  }
  return { beforeLoad: beforeLoad };
});
