// A Suitelet whose later define returns entry points of two script types. NetSuite uses
// only the first define, so entryPoints checks only the first; noMultipleDefine reports
// the later one. entryPoints once checked every define.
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
