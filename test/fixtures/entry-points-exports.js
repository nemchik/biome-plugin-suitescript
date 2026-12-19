/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 */
// swc's AMD output: the entry point is set on `exports`, nothing is returned.
// NetSuite creates the record and runs it (unrunnable-entry-scripts, fourth round).
define(["require", "exports", "N/log"], function (require, exports, _log) {
  "use strict";
  Object.defineProperty(exports, "execute", {
    enumerable: true,
    get: function () {
      return execute;
    },
  });
  const execute = (_scriptContext) => {
    _log.audit("execute", "ran");
  };
});
