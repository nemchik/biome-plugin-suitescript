/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 */
define(["N/search"], (search) => {
  const rows = search.create({ type: "customer" }).run().getRange({ start: 0, end: 10 });
  // Reported: each way to write getInputData, returning a variable declared outside it.
  function getInputData() {
    return rows;
  }
  const inArrow = () => {
    const getInputData = () => {
      return rows;
    };
    return getInputData;
  };
  const method = {
    getInputData() {
      return rows;
    },
  };
  const property = {
    "getInputData": function () {
      return rows;
    },
  };
  const assigned = {};
  assigned.getInputData = () => {
    return rows;
  };
  // Missed: an arrow function without a `return`.
  const expression = { getInputData: () => rows };
  const map = () => {};
  return { getInputData, map };
});
