// A Suitelet whose define factory returns its entry point and also calls define: the
// record is created, and every run fails with "Mismatched anonymous define() module"
// (docs/verification/results/compiled-entry-point-shapes.md, q3b). noNestedDefineInScript
// reports the inner define; noMultipleDefine does not.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(['N/runtime'], (runtime) => {
	const ready = true;
	define([], () => ({ other: ready }));
	const onRequest = () => runtime.getCurrentScript();
	return { onRequest };
});
