/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 */
define(["N/log"], (log) => {
  const execute = () => {
    try {
      log.audit({ title: "start", details: "" });
    } catch ($e) {
      // Reported: a name with a `$` is a caught error too.
      log.error({ title: "failed", details: $e.getCode() });
    }
    try {
      log.audit({ title: "again", details: "" });
    } catch (outer) {
      try {
        log.audit({ title: "retry", details: "" });
      } catch (inner) {
        // Reported: the error of a `catch` further out.
        log.error({ title: "failed", details: outer.getDetails() });
      }
    }
    // Not reported: not a caught error.
    const $f = { getCode: () => 1 };
    log.audit({ title: "code", details: $f.getCode() });
  };
  return { execute };
});
