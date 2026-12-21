// A file-level `var define;` with no initializer leaves the global unchanged when the
// file runs as a script, so the inner define is still an AMD define (q3b's shape):
// noNestedDefineInScript reports it.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
var define;
define(['N/runtime'], (runtime) => {
	define([], () => ({ other: 1 }));
	const onRequest = () => runtime.getCurrentScript();
	return { onRequest };
});
