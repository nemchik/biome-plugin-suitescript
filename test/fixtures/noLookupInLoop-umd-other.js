// A UMD wrapper that loads the project's own store, not N/record. Nothing is reported.
(function (root, factory) {
  if (typeof define === "function" && define.amd) define(["./record"], factory);
})(this, function (record) {
  return { all: (ids) => ids.map((id) => record.load(id)) };
});
