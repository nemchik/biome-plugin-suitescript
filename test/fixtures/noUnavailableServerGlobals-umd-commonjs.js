/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Wrappers that check one of `module` and `exports` and use the other: CommonJS gives a
// file both or neither, so none is reported.
// CryptoJS:
(function (root, factory) {
	if (typeof exports === "object") {
		module.exports = exports = factory();
	} else if (typeof define === "function" && define.amd) {
		define([], factory);
	} else {
		root.CryptoJS = factory();
	}
}(this, function () { return 1; }));
