// A module passed to a factory declared elsewhere is known only by its usual name.
(function (root, factory) {
  if (typeof define === "function" && define.amd) define(["N/record", "N/search"], factory);
})(this, function (record, search) {
  const all = (ids) => {
    for (const id of ids) {
      record.load({ type: "customer", id }); // reported
      search.lookupFields({ type: "customer", id, columns: ["email"] }); // reported
    }
  };
  return { all };
});
