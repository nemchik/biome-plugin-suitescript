/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 */
define(["N/search"], (search) => {
  const getInputData = () => {
    const rows = search.create({ type: "customer" });
    const count = () => {
      const rows = search.create({ type: "customer" }).run().getRange({ start: 0, end: 10 });
      return rows.length;
    };
    count();
    // Not reported: this is the search object, not the results the inner `rows` holds.
    return rows;
  };
  const map = () => {};
  return { getInputData, map };
});
