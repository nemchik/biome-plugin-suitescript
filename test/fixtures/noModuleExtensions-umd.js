// A UMD file: only the names in its `define` are AMD's. The `require` of the CommonJS
// branch is Node's.
(function (root, factory) {
  if (typeof define === "function" && define.amd) define(["./helper.js"], factory); // reported
  else module.exports = factory(require("./helper.js"));
})(this, (helper) => ({ helper }));
