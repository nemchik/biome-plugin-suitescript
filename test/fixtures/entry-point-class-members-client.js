/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
define(["N/log"], (log) => {
  // Left alone: only the script calls it, so NetSuite never reads what it returns.
  const note = (context) => {
    log.debug("save", context.mode);
  };
  class Steps {
    all() {
      return { saveRecord: note };
    }
  }
  const pageInit = (context) => new Steps().all().saveRecord(context);
  // Reported: the module returns it.
  const check = (context) => {
    log.debug("save", context.mode);
  };
  return { pageInit, saveRecord: check };
});
