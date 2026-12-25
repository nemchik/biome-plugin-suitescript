/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/query"], (query) => {
	const RECENT = "SELECT id FROM transaction ORDER BY id DESC limit ?";

	const onRequest = (context) => {
		// Reported: LIMIT does not parse in SuiteQL.
		query.runSuiteQL({ query: "SELECT id FROM customer LIMIT 10" });
		query.runSuiteQL.promise(`SELECT id FROM customer
			ORDER BY id LIMIT 5`);
		query.runSuiteQL({ query: RECENT, params: [5] });
		query.runSuiteQL({ query: "SELECT id FROM customer UNION ALL SELECT id FROM vendor LIMIT 10" });
		// Not reported: FETCH FIRST, ROWNUM, and LIMIT inside a string literal.
		query.runSuiteQL({ query: "SELECT id FROM customer FETCH FIRST 10 ROWS ONLY" });
		query.runSuiteQL({ query: "SELECT id FROM customer WHERE ROWNUM <= 10" });
		query.runSuiteQL({
			query: "SELECT id FROM (SELECT id FROM customer UNION ALL SELECT id FROM vendor) FETCH FIRST 10 ROWS ONLY",
		});
		query.runSuiteQL({ query: "SELECT id FROM customer WHERE memo = 'LIMIT 10'" });
		context.response.write("ok");
	};

	return { onRequest };
});
