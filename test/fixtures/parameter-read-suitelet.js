/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/log", "N/record"], (log, record) => {
	const serve = (context) => {
		// Reported: the request headers, however they are read.
		const { "request": quoted } = context;
		log.debug("Quoted key", quoted.headers);
		const { request: { headers } } = context;
		log.debug("Nested", headers);
		log.debug("In an object", { headers });
		log.debug("Brackets", context["request"]["headers"]);
		var copy = context.request;
		log.debug("Copied to a var", copy.headers);
		// Reported: the request parameters.
		record.load({ type: "customer", id: context["request"].parameters["id"] });
		const { "parameters": sent } = quoted;
		record.load({ type: "customer", id: sent.id });
		// Not reported: one header, and a variable that is assigned again.
		log.debug("One header", headers["user-agent"]);
		let changed = context.request;
		changed = { headers: {} };
		log.debug("Assigned again", changed.headers);
		// Reported: the rest of the context.
		const { response, ...rest } = context;
		log.debug("Rest", rest.request.headers);
		response.write("");
		// Not reported: another property of the context.
		const { other: { request } } = context;
		log.debug("Not the request", request.headers);
	};
	return { onRequest: serve };
});
