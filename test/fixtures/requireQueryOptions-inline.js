/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Reported, each on its own line: a column written inline in query.create, with a formula and no type.
define(["N/query", "N/search"], (query, search) => {
	const { ReturnType } = query;
	const alias = query;
	const onRequest = (context) => {
		const more = context.request.parameters;
		const formula = "1";
		const type = ReturnType.INTEGER;
		const customer = "customer";
		query.create({ type: "customer", columns: [{ formula: "1" }] });
		alias.create({
			type: customer,
			columns: [
				{ fieldId: "id" },
				{ formula, label: "One" },
				...more.columns,
				{ "formula": "2" },
			],
		});

		// Not reported: the column has its type, or no formula.
		query.create({ type: customer, columns: [{ formula, type }, { fieldId: "id" }] });
		// Not reported: noQueryColumnFieldAndFormula reports it, and NetSuite throws that error first.
		query.create({ type: customer, columns: [{ fieldId: "id", formula }] });
		// Not reported: a spread or a computed key may give the type, or other columns.
		query.create({ type: customer, columns: [{ formula, ...more }] });
		query.create({ type: customer, columns: [{ formula, ["type"]: type }] });
		query.create({ type: customer, columns: [{ formula }], ...more });
		query.create({ type: customer, columns: [{ formula }], [more.key]: [] });
		// Not reported: columns that are not written inline.
		const columns = [{ formula }];
		query.create({ type: customer, columns });
		query.create({ type: customer, columns: more.columns });
		query.create({ type: customer, columns: [more.column] });
		// Not reported: other options, which the rule does not read (NetSuite refuses them without a type too).
		query.create({
			type: customer,
			columns: [{ fieldId: "id" }],
			condition: { formula },
			sort: [{ formula }],
		});
		// Not reported: the object is not N/query's.
		search.create({ type: customer, columns: [{ formula }] });
		more.create({ type: customer, columns: [{ formula }] });
		context.response.write({ output: "done" });
	};
	return { onRequest };
});
