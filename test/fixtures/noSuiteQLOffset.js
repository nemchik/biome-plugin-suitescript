/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/query", "./db"], (query, db) => {
	const SECOND_PAGE = "SELECT id FROM customer ORDER BY id OFFSET 10 ROWS";
	const SORTED = "SELECT id FROM customer ORDER BY id";
	const FIRST = 0;
	const BOUND = "?";
	const BOUND_TEMPLATE = `?`;
	const CLAUSE = "OFFSET 10 ROWS";
	const own = { runSuiteQL: (options) => options.query };

	const onRequest = (context) => {
		const page = Number(context.request.parameters.page);
		const paged = `${SORTED} OFFSET ${page * 10} ROWS FETCH NEXT 10 ROWS ONLY`;

		// Reported: OFFSET with a number, in any letter case, anywhere in the query.
		query.runSuiteQL({ query: "SELECT id FROM customer ORDER BY id OFFSET 10 ROWS FETCH NEXT 10 ROWS ONLY" });
		query.runSuiteQL("select id from customer order by id offset 1 row");
		query.runSuiteQL({ query: "SELECT id FROM (SELECT id FROM customer ORDER BY id OFFSET 10 ROWS) WHERE id > 5" });
		query.runSuiteQL({ query: "SELECT c.id FROM customer c JOIN entity e ON e.id = c.id ORDER BY c.id OFFSET 10 ROWS" });
		query.runSuiteQL.promise({ query: SECOND_PAGE });
		query.runSuiteQLPaged({ query: SECOND_PAGE, pageSize: 50 });
		query.runSuiteQLPaged.promise({ query: SECOND_PAGE, pageSize: 50 });
		query.runSuiteQL({ query: "SELECT id FROM customer\nOFFSET 10 ROWS" });
		query.runSuiteQL({ query: "SELECT id FROM customer WHERE memo = 'it''s' /* page 2 */ OFFSET /* rows */ 10 ROWS" });

		// Reported: OFFSET with an expression, interpolated or concatenated.
		query.runSuiteQL({ query: paged });
		query.runSuiteQL({ query: `SELECT id FROM customer
			ORDER BY id
			OFFSET ${page * 10} ROWS` });
		query.runSuiteQL({ query: "SELECT id FROM customer OFFSET " + (page - 1) * 10 + " ROWS" });
		query.runSuiteQL({ query: SORTED + " OFFSET " + (page + 1) + " ROWS FETCH NEXT 10 ROWS ONLY" });
		query.runSuiteQL({ query: "SELECT id FROM customer " + "OFFSET " + "10 ROWS" });

		// Reported: the module may be a helper's parameter.
		const helper = (module) => module.runSuiteQL({ query: SECOND_PAGE });

		// Not reported: an offset of 0 skips nothing.
		query.runSuiteQL({ query: "SELECT id FROM customer OFFSET 0 ROWS FETCH NEXT 10 ROWS ONLY" });
		query.runSuiteQL({ query: `SELECT id FROM customer OFFSET ${FIRST} ROWS` });
		// Not reported: a bound offset and one without ROWS do not parse, so they are not ignored.
		query.runSuiteQL({ query: "SELECT id FROM customer OFFSET ? ROWS", params: [10] });
		query.runSuiteQL({ query: `SELECT id FROM customer OFFSET ${BOUND} ROWS`, params: [10] });
		query.runSuiteQL({ query: `SELECT id FROM customer OFFSET ${BOUND_TEMPLATE} ROWS`, params: [10] });
		query.runSuiteQL({ query: "SELECT id FROM customer OFFSET 10" });
		query.runSuiteQL({ query: `SELECT id FROM customer OFFSET ${page}` });
		// Not reported: OFFSET in a quoted string, a quoted name or a comment.
		query.runSuiteQL({ query: "SELECT id FROM customer WHERE memo = 'it''s OFFSET 10 ROWS'" });
		query.runSuiteQL({ query: 'SELECT id AS "OFFSET 10 ROWS" FROM customer' });
		query.runSuiteQL({ query: "SELECT id FROM customer -- OFFSET 10 ROWS" });
		query.runSuiteQL({ query: `SELECT id /* OFFSET ${page}
			ROWS OFFSET 10 ROWS */ FROM customer` });
		// Not reported: a column or an alias named offset.
		query.runSuiteQL({ query: "SELECT offset, id AS offset FROM customrecord_page WHERE offset > 10 ORDER BY offset" });
		// Not reported: a clause held in a variable, which is not read.
		query.runSuiteQL({ query: `${SORTED} ${CLAUSE}` });
		// Not reported: another object's runSuiteQL, which may page by itself.
		db.runSuiteQL({ query: SECOND_PAGE });
		db.reports.runSuiteQL.promise({ query: SECOND_PAGE });
		own.runSuiteQL({ query: SECOND_PAGE });
		// Not reported: paging that works.
		query.runSuiteQL({
			query: `SELECT id FROM (SELECT x.id AS id, ROWNUM AS rn FROM (${SORTED}) x WHERE ROWNUM <= ?) WHERE rn > ?`,
			params: [20, 10],
		});
		query.runSuiteQLPaged({ query: SORTED, pageSize: 50 });
		// Not reported: a column named offset in a window, before the ROWS of its frame.
		const dir = context.request.parameters.dir === "desc" ? "DESC" : "ASC";
		query.runSuiteQL({
			query: `SELECT SUM(n) OVER (ORDER BY offset ${dir} ROWS BETWEEN 1 PRECEDING AND CURRENT ROW) FROM customrecord_page`,
		});
		query.runSuiteQL({ query: `SELECT SUM(n) OVER (ORDER BY t.offset ${dir} ROWS UNBOUNDED PRECEDING) FROM customrecord_page t` });
		query.runSuiteQL({ query: `SELECT SUM(n) OVER (ORDER BY offset ${dir} ROWS CURRENT ROW) FROM customrecord_page` });
		query.runSuiteQL({ query: `SELECT SUM(n) OVER (ORDER BY offset ${dir} rows ${page} preceding) FROM customrecord_page` });
		// Reported: OFFSET after a window, and in a subquery with FETCH.
		query.runSuiteQL({
			query: `SELECT SUM(n) OVER (ORDER BY offset ${dir} ROWS UNBOUNDED PRECEDING) FROM customrecord_page ORDER BY id OFFSET ${page} ROWS`,
		});
		query.runSuiteQL({
			query: `SELECT id FROM (SELECT id FROM customer ORDER BY id OFFSET ${page} ROWS FETCH NEXT 10 ROWS ONLY) WHERE id > 5`,
		});
		query.runSuiteQL({ query: `SELECT id FROM (SELECT id FROM customer ORDER BY id OFFSET ${page} ROWS) WHERE id > 5` });
		// Not reported: OFFSET after a comment or a quote that does not end.
		query.runSuiteQL({ query: "SELECT id FROM customer /* OFFSET 10 ROWS" });
		query.runSuiteQL({ query: "SELECT id FROM customer WHERE memo = 'a OFFSET 10 ROWS" });
		context.response.write(helper(query));
	};

	return { onRequest };
});
