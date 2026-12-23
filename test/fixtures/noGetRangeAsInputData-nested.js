/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 */
define(["N/search"], (search) => {
  const getInputData = () => {
    const results = search.create({ type: "customer" }).run();
    const first = results.getRange({ start: 0, end: 1 });
    // Not reported: a callback or a helper returns to its own caller, not to NetSuite.
    const pairs = ["a", "b"].map((id) => {
      return first;
    });
    const page = (start) => {
      const rows = results.getRange({ start, end: start + 1000 });
      return rows;
    };
    const nextPage = (start) => {
      return results.getRange({ start, end: start + 1000 });
    };
    return [pairs.length, page(0).length, nextPage(1000).length];
  };
  const map = () => {};
  return { getInputData, map };
});
