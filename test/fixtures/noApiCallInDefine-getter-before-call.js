/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
// swc's output for a module with two exports, and a class with an early return in its
// constructor: a `return` inside a getter or a constructor does not end the define
// callback, so the call after them runs while it runs.
define(["require", "exports", "N/record"], function (require, exports, _record) {
  "use strict";
  function _export(target, all) {
    for (var name in all)
      Object.defineProperty(target, name, {
        enumerable: true,
        get: Object.getOwnPropertyDescriptor(all, name).get,
      });
  }
  _export(exports, {
    get afterSubmit() {
      return afterSubmit;
    },
    get beforeLoad() {
      return beforeLoad;
    },
  });
  class Money {
    constructor(cents) {
      if (!cents) return;
      this.cents = cents;
    }
  }
  const draft = _record.create({ type: "customer" });
  const beforeLoad = (context) => new Money(draft.id);
  const afterSubmit = (context) => {};
});
