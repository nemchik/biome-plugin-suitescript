/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Options whose key is computed. A string in the brackets is the name of the option. Any other
// computed key may be any option, so the object is not checked.
define(["N/crypto", "N/query", "N/record", "N/ui/serverWidget"], (crypto, query, record, serverWidget) => {
	const onRequest = (context) => {
		const { key, type, label, formula, value } = context.request.parameters;
		const { response } = context;
		const form = serverWidget.createForm({ title: "Form" });
		const customers = query.create({ type: "customer" });

		// Not reported: the option is there, in a computed key.
		record.load({ ["type"]: type, id: 1 });
		record.load({ ['type']: type, id: 1 });
		record.load({ [`type`]: type, id: 1 });
		record.load({ [ "type" ]: type, [ `id` ]: 1 });
		record.load({ get ["type"]() { return type; }, ["id"]() {} });
		customers.createColumn({ formula: "1", ["type"]: type });
		customers.createCondition({ ["fieldId"]: "id", [`operator`]: "ANY_OF" });
		customers.createSort({ ["column"]: value });
		query.create({ type: "customer", columns: [{ formula, ["type"]: type }] });
		form.addField({ ["id"]: "custpage_a", type, label });
		response.setHeader({ ["name"]: "a", value: "b" });

		// Not reported: the key cannot be known, so it may be the option.
		record.load({ [key]: type, id: 1 });
		record.load({ [`${key}`]: type, id: 1 });
		record.load({ [`ty${key}`]: type, id: 1 });
		record.load({ [String.raw`type`]: type, id: 1 });
		record.load({ ["ty" + "pe"]: type, id: 1 });
		record.load({ [key]() {}, id: 1 });
		record.load({ get [key]() { return type; }, id: 1 });
		customers.createColumn({ formula: "1", [key]: type });
		query.create({ type: "customer", columns: [{ formula, [key]: type }] });
		form.addField({ [key]: "custpage_a", type, label });
		response.setHeader({ [key]: "a", value: "b" });

		// Not reported: the option is there, in a key of another form.
		record.load({ "type": type, 'id': 1 });
		record.load({ type, id() {} });
		record.load({ get type() { return type; }, id: 1 });

		// Reported: the option is missing, and every key is known.
		record.load({ ["type"]: type }); // needs the id
		record.load({ [`id`]: 1 }); // needs the type
		record.load({ type, ["isDynamic"]: true }); // needs the id
		record.load({ type, 0: 1 }); // needs the id
		record.load({ type, get isDynamic() { return true; } }); // needs the id
		record.load({ type, isDynamic() {} }); // needs the id
		customers.createColumn({ ["formula"]: "1" }); // needs the type
		customers.createColumn({ formula, ["label"]: label }); // needs the type
		query.create({ type: "customer", columns: [{ formula, ["label"]: label }] }); // needs the type
		form.addField({ ["id"]: "custpage_a", type }); // needs the label
		response.setHeader({ ["name"]: "a" }); // needs the value

		// Reported by noSecretKeyGuidAndSecret: both are there.
		crypto.createSecretKey({ guid: "g", ["secret"]: "custsecret_a" });
		crypto.createSecretKey({ guid: "g", [key]: "custsecret_a" }); // not reported: the key may be any option

		// Reported by noQueryColumnFieldAndFormula, in a quoted `columns`.
		query.create({ type: "customer", "columns": [{ fieldId: "id", formula, type }] });
		query.create({ type: "customer", 'columns': [{ fieldId: "id", formula, type }] });

		// Not reported: an object with a key that cannot be known is not checked, as with a spread.
		crypto.createSecretKey({ guid: "g", secret: "custsecret_a", [key]: value });
		query.create({ type: "customer", [`columns`]: [{ formula }] }); // nor a computed `columns`
		record.load({ [key]: type }); // one of the two is missing, whatever the key is

		// Not reported: the option is there, in a computed key with an escape.
		record.load({ ["ty\x70e"]: type, id: 1 });
		record.load({ [`ty\x70e`]: type, id: 1 });
		customers.createColumn({ formula: "1", ["ty\x70e"]: type });
		query.create({ type: "customer", columns: [{ formula, ["\u0066ieldId"]: "id" }] });

		// Reported: what the computed keys name is not allowed, or needs another option.
		crypto.createSecretKey({ ["guid"]: "g", ["secret"]: "custsecret_a" });
		customers.createColumn({ fieldId: "id", ["formula"]: "1" }); // needs the type
	};
	return { onRequest };
});
