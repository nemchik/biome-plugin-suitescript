/**
 * @NApiVersion 2.1
 */
// swc's output shape with a call at module scope: refused through any script that
// lists it as a dependency (unrunnable-entry-scripts, fourth round).
define(["require", "exports", "N/record"], function (require, exports, _record) {
  "use strict";
  Object.defineProperty(exports, "draft", {
    enumerable: true,
    get: function () {
      return draft;
    },
  });
  const draft = _record.create({ type: "customer" });
});
