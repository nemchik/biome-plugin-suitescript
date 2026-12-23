// A factory declared by name and passed to define, whose parameters are the modules.
(function (root) {
  if (typeof define === "function" && define.amd) define(["N/record"], factory);
  else root.loader = factory(root.record);

  function factory(record) {
    return { all: (ids) => ids.map((id) => record.load({ type: "customer", id })) }; // reported
  }
})(this);
