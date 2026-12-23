/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 */
define(["N/search"], (search) => {
  const getInputData = () => {
    const rows = search.create({ type: "customer" }).run().getRange({ start: 0, end: 10 });
    // Reported: parentheses change nothing.
    return (rows);
  };
  const map = () => {};
  return { getInputData, map };
});
