/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// A Suitelet whose factory, given by name, returns its entry point inside an `if`:
// noInvalidEntryPoints reads that `return` too, and does not report it (#344).
define(["N/runtime"], factory);

function factory(runtime) {
	const onRequest = (context) => context.response.write("ok");
	if (runtime.envType) {
		return { onRequest };
	}
	return {};
}
