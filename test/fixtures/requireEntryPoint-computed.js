// requireEntryPoint: the entry point is returned under a computed key, which the rule
// cannot read, so it does not report the file.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([], () => {
	const name = "onRequest";
	return { [name]: (context) => context.response.write("ok") };
});
