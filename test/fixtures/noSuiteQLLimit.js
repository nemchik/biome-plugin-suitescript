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
		// Not reported: LIMIT in a comment or a quoted name.
		query.runSuiteQL({ query: "SELECT id FROM customer /* LIMIT 5 */" });
		query.runSuiteQL({ query: "SELECT id FROM customer -- LIMIT 5" });
		query.runSuiteQL({ query: 'SELECT id AS "LIMIT 5" FROM customer' });
		query.runSuiteQL({ query: `SELECT id -- it's LIMIT 5
			/* "LIMIT 5
			LIMIT 5 */ FROM customer` });
		query.runSuiteQL({ query: "SELECT id FROM customer WHERE memo = 'it''s -- LIMIT 5'" });
		query.runSuiteQL({ query: "SELECT id FROM customer " + "/* the first " + "LIMIT 5 */" });
		// Not reported: LIMIT after a comment or a quote that does not end.
		query.runSuiteQL({ query: "SELECT id FROM customer /* LIMIT 5" });
		query.runSuiteQL({ query: "SELECT id FROM customer WHERE memo = 'it''s LIMIT 5" });
		query.runSuiteQL({ query: 'SELECT id AS "LIMIT 5 FROM customer' });
		// Not reported: a query with an interpolated or concatenated value, or in a tagged template.
		const { rows } = context.request.parameters;
		query.runSuiteQL({ query: `SELECT id FROM customer WHERE id > ${rows} LIMIT 5` });
		query.runSuiteQL({ query: `SELECT id FROM customer LIMIT ${rows}` });
		query.runSuiteQL({ query: "SELECT id FROM customer WHERE id > " + rows + " LIMIT 5" });
		query.runSuiteQL({ query: String.raw`SELECT id FROM customer LIMIT 5` });
		// Reported: LIMIT beside a comment, a quoted string or a quoted name.
		query.runSuiteQL({ query: "SELECT id FROM customer LIMIT 5" });
		query.runSuiteQL({ query: "SELECT /*+ FIRST_ROWS(5) */ id FROM customer /* it's */ LIMIT 5" });
		query.runSuiteQL({ query: "SELECT id -- it's the \"id\nFROM customer LIMIT 5" });
		query.runSuiteQL({ query: `SELECT id -- the id
			FROM customer LIMIT 5` });
		query.runSuiteQL({ query: "SELECT id AS \"/*\" FROM customer WHERE memo = '--' LIMIT 5" });
		query.runSuiteQL({ query: "SELECT id FROM customer WHERE memo = 'it''s' LIMIT 5" });
		// Reported: a LIMIT that only the text at run time shows, with its parts joined, after an escape or beside a comment.
		query.runSuiteQL({ query: "SELECT id FROM customer\nLIMIT " + "5" });
		query.runSuiteQL({ query: "SELECT id FROM customer\nLIMIT 5" });
		query.runSuiteQL({ query: "SELECT id FROM customer LIMIT\t5" });
		query.runSuiteQL({ query: "SELECT id FROM customer LIMIT /* n */ 5" });
		// Not reported: LIMIT in a JavaScript comment between the parts.
		query.runSuiteQL({ query: "SELECT id " + // LIMIT 5
			"FROM customer" });
		context.response.write("ok");
	};

	return { onRequest };
});
