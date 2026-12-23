// The `require` that define() provides, in each place it does. Each path is reported.
define(["require", "N/log"], (require, log) => {
  const load = (path) => require([path], (m) => log.debug("loaded", m));
  return { load };
});
define(["N/log", "require"], function (_log, req) {
  return { load: (path) => req(path) };
});
define(function (require, exports) {
  exports.load = (path) => require(path);
});
define("named", (require) => ({ load: (path) => require(path) }));
define((require) => ({ load: () => require("N/record") }));
