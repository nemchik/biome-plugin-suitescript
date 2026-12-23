// requireEntryPoint: a Suitelet that returns no Suitelet entry point from any branch, so
// NetSuite refuses its script record whichever one runs. The `return` that has one is a
// nested function's, not the factory's (#344).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/runtime"], (runtime) => {
	const handleRequest = (context) => context.response.write("ok");
	function unused() {
		return { onRequest: handleRequest };
	}
	if (runtime.envType) {
		return { handleRequest };
	}
	return {};
});
