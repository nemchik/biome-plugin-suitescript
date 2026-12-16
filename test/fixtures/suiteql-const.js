/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 */
define(["N/query"], (query) => {
	// Reported: a const initialised with a literal or an expression-free template literal.
	const ALL_CUSTOMERS = "SELECT * FROM customer";
	const NOTES = `SELECT t.id FROM transaction t JOIN SystemNote sn ON sn.recordid = t.id`;
	const ALL_ITEMS = `SELECT * FROM item`;

	// Not reported: not a const, or built with an expression (noDynamicSuiteQL's).
	let maybe = "SELECT * FROM employee";
	let never = "SELECT * FROM partner";
	const table = "vendor";
	const built = `SELECT * FROM ${table} JOIN SystemNote sn ON sn.recordid = id`;

	const execute = () => {
		query.runSuiteQL({ query: ALL_CUSTOMERS });
		query.runSuiteQL(NOTES);
		query.runSuiteQLPaged({ query: ALL_ITEMS, pageSize: 10 });
		query.runSuiteQL({ query: maybe });
		query.runSuiteQL({ query: never });
		query.runSuiteQL({ query: built });
		maybe = "SELECT id FROM employee";
		const run = (sql) => query.runSuiteQL(sql);
		run("SELECT id FROM customer");
	};

	return { execute };
});
