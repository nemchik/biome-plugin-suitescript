/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 */
define(["N/log"], (log) => {
  const execute = () => {
    const failed = (new Error("Order not found"));
    // Reported: parentheses around the error, or around the variable, change nothing.
    log.error("a", JSON.stringify(failed));
    log.error("b", JSON.stringify((failed)));
  };
  return { execute };
});
