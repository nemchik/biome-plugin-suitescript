/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// The wrapper TypeScript writes for `"module": "umd"`: it checks `module` and uses
// `exports`. Nothing is reported.
(function (factory) {
	if (typeof module === "object" && typeof module.exports === "object") {
		var v = factory(require, exports);
		if (v !== undefined) module.exports = v;
	}
	else if (typeof define === "function" && define.amd) {
		define(["require", "exports"], factory);
	}
})(function (require, exports) {
	Object.defineProperty(exports, "__esModule", { value: true });
	exports.a = 1;
});
