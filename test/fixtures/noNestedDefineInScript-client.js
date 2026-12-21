// A client script loads through another loader, and the shape was not tried in one:
// noMultipleDefine reports it.
/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
define(['N/currentRecord'], (currentRecord) => {
	define([], () => ({ other: 1 }));
	const pageInit = () => currentRecord.get();
	return { pageInit };
});
