/**
 * @NApiVersion 2.1
 */
// In the shape of the library deployed in unrunnable-entry-scripts, fourth round (without
// its N/log dependency), refused through a script that lists it as a dependency: swc's
// helper for a module's exports, whose getter returns, then a call at module scope.
define(["require", "exports", "N/record"], function (require, exports, _record) {
    "use strict";
    function _export(target, all) {
        for (var name in all) Object.defineProperty(target, name, {
            enumerable: true,
            get: Object.getOwnPropertyDescriptor(all, name).get
        });
    }
    _export(exports, {
        get draft() { return draft; }
    });
    const draft = _record.create({ type: "customer" });
});
