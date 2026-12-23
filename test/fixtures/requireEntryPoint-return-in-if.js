// requireEntryPoint: a Suitelet that returns its entry point inside an `if`, and nothing
// after it. The rule reads every `return`, so it is not reported (#344).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/runtime"], (runtime) => {
	const onRequest = (context) => context.response.write("ok");
	if (runtime.envType) {
		return { onRequest };
	}
	return {};
});
