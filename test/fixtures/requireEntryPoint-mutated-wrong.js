// requireEntryPoint: a Suitelet whose returned object is given only a user event entry
// point, so it returns none of a Suitelet's: NetSuite refuses its script record
// (docs/verification/results/unrunnable-entry-scripts.md, seventh round).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([], () => {
	const handlers = {};
	handlers.beforeLoad = () => {};
	return handlers;
});
