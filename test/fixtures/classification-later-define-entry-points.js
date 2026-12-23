// A Suitelet whose later define returns entry points of two script types. NetSuite uses
// only the first define, so noInvalidEntryPoints checks only the first; noMultipleDefine reports
// the later one. noInvalidEntryPoints once checked every define.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([], () => {
	const onRequest = (context) => context.response.write('ok');
	return { onRequest };
});
define([], () => {
	const pageInit = () => {};
	const beforeLoad = () => {};
	return { pageInit, beforeLoad };
});
