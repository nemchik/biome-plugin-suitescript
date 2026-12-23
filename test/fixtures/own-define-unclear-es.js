// define may be NetSuite's, by way of root or amd, so the file is not read by its exports, and
// requireEntryPoint has no finding (#345).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
const amd = globalThis.define;
(function (root) {
	const define = root.define || amd;
	define([], () => ({ onRequest: () => {} }));
})(globalThis);
export const other = 1;
