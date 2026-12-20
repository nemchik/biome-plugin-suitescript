// requireEntryPoint: the returned object gets its entry point from a computed assignment
// or a call the rule cannot read, so it does not report the file.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([], () => {
	const name = "onRequest";
	const exportsObject = {};
	exportsObject[name] = (context) => context.response.write("ok");
	return exportsObject;
});
