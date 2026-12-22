// noRefusedModuleScopeCalls: the global log at a RESTlet's module scope. NetSuite refused
// log.debug, as the global and through N/log (unrunnable-entry-scripts.md).
/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
define([], () => {
	log.audit('loaded', 'yes');
	return { get: () => 'ok' };
});
