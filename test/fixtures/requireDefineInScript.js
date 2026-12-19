// requireDefineInScript: a Suitelet with a top-level require and no define. NetSuite
// refuses its script record (docs/verification/results/unrunnable-entry-scripts.md).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
require(["N/runtime"], (runtime) => {
	const onRequest = (context) => context.response.write(typeof runtime);
	return { onRequest };
});
