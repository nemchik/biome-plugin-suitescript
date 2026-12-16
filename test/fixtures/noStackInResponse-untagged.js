/**
 * @NApiVersion 2.1
 * @NModuleScope SameAccount
 */
define(["N/record"], (record) => {
	// Reported: a stack returned from an entry point.
	const post = (body) => {
		try {
			return record.create({ type: body.type }).save();
		} catch (e) {
			return JSON.stringify({ message: e.message, stack: e.stack });
		}
	};

	// Not reported: a helper, a nested callback, and a logged (not returned) stack.
	function format(e) {
		return { stack: e.stack };
	}

	function put(body) {
		try {
			return record.load({ type: body.type, id: body.id }).save();
		} catch (e) {
			log.error({ title: "put", details: e.stack });
			return { error: e.message, errors: [e].map((x) => { return x.stack; }) };
		}
	}

	return {
		get: (params) => {
			try {
				return record.load({ type: params.type, id: params.id }).toJSON();
			} catch (e) {
				return { error: e.message, stack: e.stack };
			}
		},
		post,
		put,
		delete: (params) => ({ deleted: params.id, trace: new Error().stack }),
		format,
	};
});
