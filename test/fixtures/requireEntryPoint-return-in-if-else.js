// requireEntryPoint: a Suitelet whose every `return` is in a branch, with none at the top
// level of the factory. Not reported: both return its entry point (#344).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/runtime"], (runtime) => {
	const onRequest = (context) => context.response.write("ok");
	if (runtime.envType) {
		return { onRequest };
	} else {
		return { onRequest };
	}
});
