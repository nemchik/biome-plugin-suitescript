// A 2.0 Suitelet with each kind NetSuite refused at script record creation in the third
// hand check (docs/verification/results/unrunnable-entry-scripts.md): 9.
/**
 * @NApiVersion 2.0
 * @NScriptType Suitelet
 */
define([], function () {
	function onRequest(context) {
		var K = class {};
		for (let i = 0; i < 2; i++) {}
		var f = async function () {};
		var g = function* () {};
		var o = {};
		var k = 'a';
		var call = o.f?.();
		var computed = o?.[k];
		var [a, ...rest] = [1, 2];
		var [c = 1] = [];
		var d;
		({ d } = o);
		return [K, f, g, call, computed, a, rest, c, d];
	}
	return { onRequest: onRequest };
});
