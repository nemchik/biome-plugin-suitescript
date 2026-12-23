/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
define(["N/record"], (record) => {
	// Reported: a caught error returned as text from an entry point.
	const get = (params) => {
		try {
			return record.load({ type: params.type, id: params.id }).toJSON();
		} catch (e) {
			if (params.a) return String(e);
			if (params.b) return `Failed: ${e}`;
			if (params.c) return "Failed: " + e;
			if (params.d) return { ok: false, error: e.toString() };
			return e?.toString();
		}
	};

	async function post(body) {
		try {
			return await record.create.promise({ type: body.type });
		} catch (err) {
			return { error: err + "" };
		}
	}

	// Reported in a RESTlet too: the text written to a response.
	const relay = (response) => {
		try {
			record.create({ type: "task" }).save();
		} catch (e) {
			response.write({ output: e.toString() });
		}
	};

	// Not reported: the message and the name, and the text of anything but the caught error.
	const put = (body) => {
		try {
			return record.load({ type: body.type, id: body.id }).save();
		} catch (e) {
			const text = String(e); // not in the return
			log.error({ title: "put", details: e.toString() });
			if (body.a) return String(e.message);
			if (body.b) return `${e.name}: ${e.message}`;
			if (body.c) return "Failed: " + e.message;
			if (body.d) return e.message.toString();
			if (body.e) return e.name.toString() + String(body.id) + `${body.type}`;
			if (body.f) return body.id.toString();
			if (body.g) return [e].map((x) => { return x.toString(); });
			return text.length;
		}
	};

	// Not reported: `e` is no caught error here, and a helper is no entry point.
	const remove = (e) => e.toString();
	function format(value) {
		try {
			return value.trim();
		} catch (e) {
			return String(e);
		}
	}

	return { get, post, put, delete: (e) => `${e}` + String(e) + e.toString(), format, relay, remove };
});
