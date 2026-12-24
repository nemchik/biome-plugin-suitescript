/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 */
define(["N/search"], (search) => {
  const getInputData = () => {
    class Rows {
      first() {
        return search.create({ type: "customer" }).run().getRange({ end: 1, start: 0 });
      }
    }
    if (new Rows().first().length) return search.create({ type: "customer" });
    return search.create({ type: "vendor" }).run().getRange({ end: 9, start: 0 }); // reported by noGetRangeAsInputData
  };
  const map = () => {};
  return { getInputData, map };
});
