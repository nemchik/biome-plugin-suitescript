// A Suitelet whose factory returns its entry point and also calls define: the record is
// created, and every run fails with "Mismatched anonymous define() module"
// (docs/verification/results/compiled-entry-point-shapes.md). noNestedDefineInScript
// reports the inner define.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(['N/runtime'], (runtime) => {
	define([], () => ({ other: 1 }));
	const onRequest = () => runtime.getCurrentScript();
	return { onRequest };
});
