// requireEntryPoint: an EventSubscriber that returns `onEvent`, not `handle`, the entry
// point Oracle documents. Whether NetSuite refuses it through SDF, the only way Oracle
// gives to deploy the type, is unverified (docs/verification/results/
// nscripttype-value-case.md, note of 2026-12-23), so requireEntryPoint does not report it.
/**
 * @NApiVersion 2.1
 * @NScriptType EventSubscriber
 */
define([], () => ({
	onEvent(context) {},
}));
