/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// The request of an entry point with a TypeScript `this` parameter. The comments name what
// each rule reports.
define(["N/log", "N/record"], (log: any, record: any) => {
  const load = function (this: any, id: any, context: any) {
    record.load({ id: context.request.parameters.id, type: "customer" }); // not an entry point
    return id;
  };
  const onRequest = function (this: any, context: any) {
    log.debug({ details: context.request.headers, title: "headers" }); // noSensitiveLog
    record.load({ id: context.request.parameters.id, type: "customer" }); // noRequestDrivenAccess
    load(1, context);
  };
  return { onRequest };
});
