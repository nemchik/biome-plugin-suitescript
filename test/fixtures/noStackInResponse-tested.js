/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
define(["N/log", "N/record"], (logger, record) => {
	const MESSAGES = { "Error: x": "gone" };

	// Reported: the caught error's text is still what the RESTlet returns.
	const get = (params) => {
		try {
			return record.load({ type: params.type, id: params.id }).toJSON();
		} catch (e) {
			if (params.a) return String(e).trim();
			if (params.b) return { error: `Failed: ${e}`.slice(0, 300) };
			if (params.c) return ("Failed: " + e).replace(/\s+/g, " ").toUpperCase();
			if (params.d) return { error: "Failed: " + e.toString()?.substring(0, 99) };
			if (params.e) return String(e).includes("RCRD") ? "missing" : String(e);
			return { lines: String(e).split("\n") };
		}
	};

	// Not reported: the text is only compared, read, used as a key or logged.
	const post = (body) => {
		try {
			return record.create({ type: body.type }).save();
		} catch (e) {
			if (body.a) return { retry: String(e).includes("RCRD_DSNT_EXIST") };
			if (body.b) return e.toString() === "Error: x" ? "gone" : "failed";
			if (body.c) return { same: "Failed: " + e !== body.last };
			if (body.d) return { length: `${e}`.length };
			if (body.e) return { found: `Failed: ${String(e)}`.trim().indexOf("x") > -1 };
			if (body.h) return { type: typeof String(e), failed: String(e) && true };
			if (body.f) return { error: MESSAGES[String(e)] ?? "failed" };
			if (body.g) return { logged: logger.error("post", `${e}`) };
			return { logged: logger.error({ title: "post", details: "Failed: " + e }) };
		}
	};

	const put = (body, response) => {
		try {
			return record.load({ type: body.type, id: body.id }).save();
		} catch (e) {
			// Reported: the text is written, whole or in part.
			response.write({ output: String(e).trim() });
			// Not reported: only what a check of the text gives is written.
			response.write({ output: String(e).includes("RCRD") ? "missing" : "failed" });
			response.write(e.toString() === "Error: x" ? "gone" : "failed");
			return null;
		}
	};

	return { get, post, put };
});
