// A third-party UMD file: it runs in Node and in a browser too, so it is not SuiteScript.
(function (root, factory) {
  if (typeof define === "function" && define.amd) define([], factory);
  else if (typeof module === "object") module.exports = factory();
  else root.pad = factory();
})(this, function () {
  return (text) => ` ${text}`;
});
