/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 */
define(["N/search"], (search) => {
  const getInputData = () => {
    const rows = search.create({ type: "customer" }).run().getRange({ start: 0, end: 10 });
    const pick = () => {
      // Reported: the variable is declared in the function around this one.
      return rows;
    };
    if (rows.length > 1) return pick();
    // Reported: parentheses change nothing.
    return (rows);
  };
  const map = () => {};
  return { getInputData, map };
});
