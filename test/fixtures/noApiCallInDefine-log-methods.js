// log.audit, log.error and log.emergency at a Suitelet's module scope: NetSuite refused
// each at script record creation (docs/verification/results/unrunnable-entry-scripts.md): 3.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(['N/log'], (log) => {
	log.audit('loaded', 'audit');
	log.error('loaded', 'error');
	log.emergency('loaded', 'emergency');
	const onRequest = () => {};
	return { onRequest };
});
