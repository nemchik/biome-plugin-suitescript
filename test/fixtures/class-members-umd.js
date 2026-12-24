// The factory of a UMD wrapper: its `record` is N/record, a class member's own is not.
(function (root, factory) {
  if (typeof define === "function" && define.amd) define(["N/record"], factory);
  else root.lib = factory(root.record);
})(this, function (record) {
  class Store {
    all(record) {
      for (const id of [1, 2]) record.load({ id, type: "customer" });
    }
    own() {
      for (const id of [1, 2]) record.load({ id, type: "customer" }); // reported by noLookupInLoop
    }
  }
  return { Store };
});
