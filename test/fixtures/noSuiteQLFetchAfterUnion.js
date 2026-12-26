/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/query", "./db"], (query, db) => {
	const UNION = "SELECT id FROM customer UNION ALL SELECT id FROM vendor FETCH FIRST 10 ROWS ONLY";
	const PEOPLE = "SELECT id FROM customer UNION ALL SELECT id FROM vendor";
	const COUNT = 10;
	const BOUND = "?";
	const own = { runSuiteQL: (options) => options.query };

	const reported = (since, count, columns, table) => {
		// Reported: FETCH directly after each set operator.
		query.runSuiteQL({ query: "SELECT id FROM customer UNION ALL SELECT id FROM vendor FETCH FIRST 10 ROWS ONLY" });
		query.runSuiteQL("select id from customer union select id from vendor fetch next 10 rows only");
		query.runSuiteQL({ query: "SELECT id FROM customer INTERSECT SELECT id FROM vendor FETCH FIRST 10 ROWS ONLY" });
		query.runSuiteQL({ query: "SELECT id FROM customer MINUS SELECT id FROM vendor FETCH NEXT 10 ROWS ONLY" });
		query.runSuiteQL.promise({ query: UNION });
		query.runSuiteQLPaged({ query: UNION, pageSize: 50 });
		query.runSuiteQLPaged.promise({ query: UNION, pageSize: 50 });
		// Reported: three branches, with subqueries and a sort.
		query.runSuiteQL({
			query: `SELECT n FROM (SELECT 1 AS n FROM DUAL) UNION SELECT n FROM (SELECT 2 AS n FROM DUAL)
				UNION ALL SELECT id FROM vendor WHERE id IN (SELECT vendor FROM item)
				ORDER BY 1
				FETCH FIRST 10 ROWS ONLY`,
		});
		// Reported: quotes and comments between the words, with parentheses in them.
		query.runSuiteQL({
			query: `SELECT id FROM customer WHERE memo = 'it''s (' /* ) */ UNION /* all */ SELECT id AS "a)" FROM vendor FETCH FIRST 10 ROWS ONLY -- (`,
		});
		// Reported: the union in parentheses, and FETCH in the subquery that holds the union.
		query.runSuiteQL({ query: "(SELECT id FROM customer UNION SELECT id FROM vendor) FETCH FIRST 10 ROWS ONLY" });
		query.runSuiteQL({ query: "SELECT id FROM (SELECT id FROM customer UNION ALL SELECT id FROM vendor FETCH FIRST 10 ROWS ONLY)" });
		query.runSuiteQL({
			query: `SELECT ${columns} FROM (SELECT id FROM customer UNION SELECT id FROM vendor FETCH FIRST ${count} ROWS ONLY) x ${table}`,
		});
		// Reported: an unknown value where it cannot change the answer.
		query.runSuiteQL({ query: "SELECT id FROM customer UNION SELECT id FROM vendor FETCH FIRST " + count + " ROWS ONLY" });
		query.runSuiteQL({ query: `SELECT id FROM customer UNION SELECT id FROM vendor FETCH FIRST ${COUNT} ROWS ONLY` });
		query.runSuiteQL({
			query: `SELECT ${columns} FROM ${table} WHERE created > '${since}' AND id <> ${count} UNION ALL SELECT id FROM vendor WHERE id IN (${columns}) AND id = ${count} FETCH FIRST 10 ROWS ONLY`,
		});
		// Reported: the module may be a helper's parameter.
		return (module) => module.runSuiteQL({ query: UNION });
	};

	const works = () => {
		// Not reported: FETCH outside the subquery that holds the set limits all its rows.
		query.runSuiteQL({ query: "SELECT id FROM (SELECT id FROM customer UNION ALL SELECT id FROM vendor) FETCH FIRST 10 ROWS ONLY" });
		query.runSuiteQL({ query: "SELECT id FROM (SELECT id FROM customer MINUS SELECT id FROM vendor) ORDER BY id FETCH FIRST 10 ROWS ONLY" });
		query.runSuiteQL({ query: "SELECT id FROM entity WHERE id IN (SELECT id FROM customer UNION SELECT id FROM vendor) FETCH FIRST 10 ROWS ONLY" });
		query.runSuiteQL({ query: "WITH p AS (SELECT id FROM customer UNION SELECT id FROM vendor) SELECT id FROM p FETCH FIRST 10 ROWS ONLY" });
		// Not reported: no set operator, or no FETCH after it.
		query.runSuiteQL({ query: "SELECT id FROM customer FETCH FIRST 10 ROWS ONLY" });
		query.runSuiteQL({ query: PEOPLE });
		query.runSuiteQL({ query: "SELECT id FROM customer UNION SELECT id FROM (SELECT id FROM vendor FETCH FIRST 10 ROWS ONLY)" });
		// Not reported: the words in a quoted string, a quoted name or a comment.
		query.runSuiteQL({ query: "SELECT id FROM customer UNION SELECT id FROM vendor WHERE memo = 'FETCH FIRST 10 ROWS ONLY'" });
		query.runSuiteQL({ query: "SELECT id FROM customer UNION SELECT id FROM vendor -- FETCH FIRST 10 ROWS ONLY" });
		query.runSuiteQL({ query: "SELECT id FROM customer /* UNION SELECT id FROM vendor */ FETCH FIRST 10 ROWS ONLY" });
		query.runSuiteQL({ query: "SELECT id FROM customer WHERE memo = ' UNION SELECT ' FETCH FIRST 10 ROWS ONLY" });
		query.runSuiteQL({ query: 'SELECT id AS " UNION SELECT " FROM customer FETCH FIRST 10 ROWS ONLY' });
		// Not reported: columns and aliases with these names.
		query.runSuiteQL({ query: "SELECT fetch first, next FROM a UNION SELECT fetch, first FROM b ORDER BY fetch" });
		query.runSuiteQL({ query: "SELECT minus, id AS union, union_id FROM a FETCH FIRST 10 ROWS ONLY" });
	};

	const notTested = () => {
		// Not reported: a last branch in parentheses, where a FETCH in it limits the whole union.
		query.runSuiteQL({ query: "SELECT id FROM customer UNION ALL (SELECT id FROM vendor FETCH FIRST 10 ROWS ONLY)" });
		query.runSuiteQL({ query: "(SELECT id FROM customer) UNION ALL (SELECT id FROM vendor) FETCH FIRST 10 ROWS ONLY" });
		// Not reported: INTERSECT and MINUS sorted, in parentheses or in a subquery with the FETCH.
		query.runSuiteQL({ query: "SELECT id FROM customer MINUS SELECT id FROM vendor ORDER BY 1 FETCH FIRST 10 ROWS ONLY" });
		query.runSuiteQL({ query: "(SELECT id FROM customer INTERSECT SELECT id FROM vendor) FETCH FIRST 10 ROWS ONLY" });
		query.runSuiteQL({ query: "SELECT id FROM (SELECT id FROM customer MINUS SELECT id FROM vendor FETCH FIRST 10 ROWS ONLY)" });
		// Not reported: other places and other forms of the clause.
		query.runSuiteQL({ query: "SELECT id FROM entity WHERE id IN (SELECT id FROM customer UNION SELECT id FROM vendor FETCH FIRST 10 ROWS ONLY)" });
		query.runSuiteQL({ query: "WITH p AS (SELECT id FROM customer) SELECT id FROM p UNION SELECT id FROM vendor FETCH FIRST 10 ROWS ONLY" });
		query.runSuiteQL({ query: "(SELECT id FROM customer UNION SELECT id FROM vendor) ORDER BY 1 FETCH FIRST 10 ROWS ONLY" });
		query.runSuiteQL({ query: "SELECT id FROM customer UNION SELECT id FROM vendor OFFSET 0 ROWS FETCH NEXT 10 ROWS ONLY" });
		query.runSuiteQL({ query: "SELECT id FROM customer UNION SELECT id FROM vendor FETCH FIRST ? ROWS ONLY", params: [10] });
		query.runSuiteQL({ query: `SELECT id FROM customer UNION SELECT id FROM vendor FETCH FIRST ${BOUND} ROWS ONLY`, params: [10] });
		query.runSuiteQL({ query: "SELECT id FROM customer UNION SELECT id FROM vendor FETCH FIRST 1 ROW ONLY" });
		// Not reported: parentheses that do not match.
		query.runSuiteQL({ query: "SELECT id FROM customer) UNION SELECT id FROM vendor FETCH FIRST 10 ROWS ONLY" });
		query.runSuiteQL({ query: "SELECT id FROM (SELECT id FROM customer UNION SELECT id FROM vendor FETCH FIRST 10 ROWS ONLY" });
	};

	const unknown = (head, tail, more) => {
		// Not reported: an unknown part that may put the set in a subquery, add a branch or be one.
		query.runSuiteQL({ query: `${head} SELECT id FROM customer UNION SELECT id FROM vendor ${tail} FETCH FIRST 10 ROWS ONLY` });
		query.runSuiteQL({ query: `SELECT id FROM customer UNION SELECT id FROM vendor ${more} FETCH FIRST 10 ROWS ONLY` });
		query.runSuiteQL({ query: `SELECT id FROM customer UNION SELECT id FROM vendor WHERE memo = 'a' ${more} FETCH FIRST 10 ROWS ONLY` });
		query.runSuiteQL({ query: `${head} (SELECT id FROM customer UNION SELECT id FROM vendor) FETCH FIRST 10 ROWS ONLY` });
		query.runSuiteQL({ query: `${head} UNION ALL ${more} FETCH FIRST 10 ROWS ONLY` });
		query.runSuiteQL({ query: `SELECT id FROM customer ${more} SELECT id FROM vendor FETCH FIRST 10 ROWS ONLY` });
		// Not reported: another object's runSuiteQL, which may limit the rows itself.
		db.runSuiteQL({ query: UNION });
		own.runSuiteQL({ query: UNION });
	};

	return { onRequest: () => [reported, works, notTested, unknown] };
});
