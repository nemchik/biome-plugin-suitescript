/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
define(["N/record"], (record) => {
	const MISSING = /RCRD_DSNT_EXIST/;
	const MESSAGES = { "Error: x": "gone" };

	// Reported: what the method or the index returns still holds the text, or part of it.
	const get = (params) => {
		try {
			return record.load({ type: params.type, id: params.id }).toJSON();
		} catch (e) {
			if (params.a) return String(e).split("\n").join("<br>");
			if (params.b) return String(e).split("\n").map((l) => l.trim()).join("<br>");
			if (params.c) return `${e}`.split("\n")[0];
			if (params.d) return { error: String(e).split("\n").slice(0, 3).join("<br>") };
			if (params.e) return `${e}`.toLocaleLowerCase();
			if (params.f) return { error: ("Failed: " + e).match(/x.*/)[0] };
			if (params.g) return e.toString().at(-1) + String(e)[0];
			if (params.h) return { lines: String(e).split("\n").length };
			// Reported: any other function or method may send its argument on.
			if (params.i) return { error: encodeURIComponent(String(e)) };
			if (params.j) return { error: MISSING.exec(String(e)) };
			if (params.k) return { error: params.pattern.test(String(e)) };
			// Reported: a branch of a condition, which is the result.
			if (params.l) return params.id ? String(e) : "failed";
			return String(e) ? String(e) : "failed";
		}
	};

	const post = (body, response) => {
		try {
			return record.create({ type: body.type }).save();
		} catch (e) {
			// Reported: the same in a response.
			response.write(String(e).split("\n").join("<br>"));
			response.write({ output: String(e).split("\n").map((l) => l.trim()).join("<br>") });
			response.write(`${e}`.split("\n")[0]);
			response.write(String(e).split("\n").slice(0, 3).join("<br>"));
			response.writeLine({ output: `${e}`.toLocaleLowerCase() });
			response.write(String(e)[0]);
			response.write(String(e) ? String(e) : "failed");
			return null;
		}
	};

	// Not reported: only what a test of the text gives is returned or written.
	const put = (body, response) => {
		try {
			return record.load({ type: body.type, id: body.id }).save();
		} catch (e) {
			response.write(/RCRD/.test(String(e)) ? "missing" : "failed");
			response.write({ output: MISSING.test(`${e}`) ? "missing" : "failed" });
			response.write(String(e) ? "failed" : "unknown");
			response.write(!String(e) ? "unknown" : "failed");
			response.write(Boolean(String(e)) ? "failed" : "unknown");
			if (body.a) return { missing: /RCRD/i.test("Failed: " + e) };
			if (body.b) return { missing: MISSING.test(e.toString().trim()) };
			if (body.c) return (String(e)) ? "failed" : "unknown";
			if (body.d) return { empty: !String(e), failed: Boolean(`${e}`.trim()) };
			if (body.e) return { empty: !!e.toString() };
			if (body.f) return { found: String(e).startsWith("Error") || `${e}`.endsWith("x") };
			if (body.g) return { at: String(e).lastIndexOf("x") + String(e).search(/x/) };
			if (body.h) return { order: String(e).localeCompare("x") };
			if (body.i) return { code: String(e).charCodeAt(0) + `${e}`.codePointAt(0) };
			if (body.j) return { found: String(e).toLocaleLowerCase().includes("x") };
			if (body.k) return { error: MESSAGES[String(e).trim()] };
			return { length: String(e).normalize().length, same: String(e).at(0) === "E" };
		}
	};

	return { get, post, put };
});
