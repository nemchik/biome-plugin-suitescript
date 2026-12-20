// requireEntryPoint: a RESTlet that returns no RESTlet entry point. NetSuite refuses a
// Suitelet that returns none of its entry points (docs/verification/results/
// unrunnable-entry-scripts.md, seventh round), which counts for every server script type
// (ADR 0016), and created RESTlet records with `get` (nscripttype-value-case.md).
/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
define([], () => ({
	onRequest(context) {},
}));
