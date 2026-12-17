/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
// A library logger bound to a local `log` has its own signature; only the
// global log (or N/log) is NetSuite's.
define(["./logger-library"], (loggerLibrary) => {
	const helper = () => {
		const log = loggerLibrary.getLogger("helper");
		log.debug("message only");
	};
	const afterSubmit = () => {
		helper();
		log.debug("title only");
	};
	return { afterSubmit };
});
