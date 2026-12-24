/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define(["N/record"], (record) => {
  // Left alone: the script calls it itself, in afterSubmit.
  const reload = (context) => record.load({ id: context.newRecord.id, type: "salesorder" });
  class Steps {
    get all() {
      return { beforeSubmit: reload };
    }
  }
  const afterSubmit = (context) => new Steps().all.beforeSubmit(context);
  // Reported: the module returns it.
  const check = (context) => record.load({ id: context.newRecord.id, type: "salesorder" });
  return { afterSubmit, beforeSubmit: check };
});
