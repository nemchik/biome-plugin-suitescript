/**
 * @NApiVersion 2.1
 */
define(["N/query"], (query) => {
	const SQL = "SELECT id FROM customer ORDER BY id OFFSET 10 ROWS";

	// Not reported: the project's own function or class, which may page by itself.
	const declared = () => {
		function runSuiteQL(sql) {
			return sql;
		}
		return runSuiteQL(SQL);
	};
	const arrow = () => {
		const runSuiteQL = (options) => options;
		const runSuiteQLPaged = function (options) {
			return options;
		};
		return [runSuiteQL({ query: SQL }), runSuiteQLPaged({ query: SQL, pageSize: 50 })];
	};
	class Db {
		static runSuiteQL(options) {
			return options;
		}
	}
	const Reports = class {
		static runSuiteQL(options) {
			return options;
		}
	};
	const classes = () => [Db.runSuiteQL({ query: SQL }), Reports.runSuiteQL({ query: SQL })];

	// Reported: the module's function, taken out of it first.
	const taken = () => {
		const { runSuiteQL, runSuiteQLPaged } = query;
		const run = query;
		return [
			runSuiteQL({ query: SQL }),
			runSuiteQLPaged({ query: SQL, pageSize: 50 }),
			run.runSuiteQL({ query: SQL }),
		];
	};
	// Reported: a variable that may hold the module's function too.
	const either = (own) => {
		let runSuiteQL = (options) => options;
		if (!own) runSuiteQL = query.runSuiteQL;
		return runSuiteQL({ query: SQL });
	};

	return { arrow, classes, declared, either, taken };
});
