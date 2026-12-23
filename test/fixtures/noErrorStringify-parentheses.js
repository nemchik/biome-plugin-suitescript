/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 */
define(["N/log"], (log) => {
  const execute = () => {
    const failed = (new Error("Order not found"));
    // Reported: parentheses around the error, the variable or the argument change nothing.
    log.error("a", JSON.stringify(failed));
    log.error("b", JSON.stringify((failed)));
    log.error("c", JSON.stringify((new Error("Order not found"))));
  };
  return { execute };
});
