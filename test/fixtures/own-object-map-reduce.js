/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 */
define(["N/search"], (search) => {
  const firstRows = (results) => results.run().getRange({ start: 0, end: 10 });
  const byItem = () => search.create({ type: "item" });
  const getInputData = () => {
    if (byItem().runPaged().count > 10) return byItem().run().getRange({ start: 0, end: 10 }); // reported
    return firstRows(byItem()); // not reported: `getRange()` is in the helper
  };
  const showErrors = (summary) => {
    // Reported: scripts often give the summary to a helper.
    summary.mapSummary.errors.iterator().each((key, error) => {
      log.error({ title: key, details: error });
    });
  };
  const map = () => {};
  const summarize = (summary) => showErrors(summary);
  return { getInputData, map, summarize };
});
