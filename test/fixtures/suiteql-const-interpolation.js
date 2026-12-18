/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// A table name cannot be a ? parameter, so a query may splice in a same-file
// const string. Only a value that can change at run time is reported.
define(["N/query"], (query) => {
	const LIST_TABLE = "customlist_example";
	const COLUMNS = "id, name";

	const onRequest = (context) => {
		query.runSuiteQL({ query: `SELECT ${COLUMNS} FROM ${LIST_TABLE}` });
		query.runSuiteQL({ query: "SELECT id FROM " + LIST_TABLE });
		const table = context.request.parameters.table;
		query.runSuiteQL({ query: `SELECT id FROM ${table}` });
	};
	return { onRequest };
});
