/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Not reported: a UMD wrapper's factory is a parameter, whatever else has its name.
((root, factory) => {
	if (typeof define === "function" && define.amd) {
		define([], factory);
	} else {
		root.library = factory();
	}
})(globalThis, () => ({ handleRequest: () => true }));

function factory() {
	return { handleRequest: () => true };
}
