/** @NApiVersion 2.1 */
// A script whose type is only implied: noModuleScopeInit's, as before.
define(["N/cache", "N/runtime"], (cache, runtime) => {
  const store = cache.getCache({ name: "a" });
  const script = runtime.getCurrentScript();
  const flag = script.getParameter({ name: "custscript_a" });
  return { onRequest: () => [store, flag] };
});
