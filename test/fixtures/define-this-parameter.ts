/** @NApiVersion 2.1 */
// TypeScript's `this` parameter only states a type, and the compiler drops it: the first
// dependency is `log`. The comments name what each rule reports.
define(["N/log", "N/record"], function (this: any, log: any, record: any) {
  const load = (id: string) => record.load({ id }); // requireOptions: no `type`
  record.load({ id: "a", type: "customer" }); // noRefusedModuleScopeCalls
  log.debug({ title: "loaded", details: "a" }); // noRefusedModuleScopeCalls
  require(["N/search"], function (this: any, s: any) {
    for (;;) s.load({ id: "customsearch_a" }); // noLookupInLoop
  });
  return { load };
});
define(["N/log", "N/record", "N/search"], function (this: any, log: any, r: any) {
  return { log, r }; // noExtraDeps: N/search. preferMatchingModuleNames: `r`
});
define(["N/log"], function (this: any, log: any, extra: any) {
  return { extra, log }; // noExtraParams: `extra`
});
define(["N/log"], function (this: any, log: any) {
  return log;
});
