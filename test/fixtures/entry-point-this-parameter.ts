/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
// TypeScript's `this` parameter takes no argument: the context is the parameter after it.
// The comments name what each rule reports.
define([], function (this: any) {
  function beforeLoad(this: any, context: any) {
    if (context.type === "create") return; // requireUserEventTypeEnum
  }
  function beforeSubmit(this: any, { type }: any) {
    if (type === "edit") return; // requireUserEventTypeEnum
  }
  // noEntryPointPositionalParams: `form`
  function afterSubmit(this: any, type: any, form: any) {
    if (form.type === "create") return; // not the context
  }
  return { afterSubmit, beforeLoad, beforeSubmit };
});
