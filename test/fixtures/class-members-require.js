/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([], () => {
  const onRequest = () => {
    require(["N/record"], (record) => {
      class Store {
        all(record) {
          for (const id of [1, 2]) record.load({ id, type: "customer" });
        }
        own() {
          for (const id of [1, 2]) record.load({ id, type: "customer" }); // reported by noLookupInLoop
        }
      }
      return Store;
    });
  };
  return { onRequest };
});
