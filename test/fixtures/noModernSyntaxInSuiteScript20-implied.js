/**
 * Its entry point implies a script type, but it has no @NScriptType: a script whose tag is
 * missing, not a library, so each construct keeps its own report.
 * @NApiVersion 2.0
 */
define([], function () {
	let count = 0;
	const next = () => count + 1;
	function onRequest(context) {
		context.response.write(String(next()));
	}
	return { onRequest: onRequest };
});
