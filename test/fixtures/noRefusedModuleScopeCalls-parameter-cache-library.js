/**
 * @NApiVersion 2.1
 */
// A library: its module scope runs when NetSuite creates the record of a script that lists it.
define(["N/cache", "N/runtime"], (cache, runtime) => {
  const store = cache.getCache({ name: "a" });
  const script = runtime.getCurrentScript();
  const flag = script.getParameter({ name: "custscript_a" });
  const read = () => script.getParameter({ name: "custscript_b" });
  return { store, flag, read };
});
