/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/log"], (log) => {
	// Not reported: a helper with two parameters, even one named like an entry point elsewhere.
	const format = (request, response) => `${request.method} ${response}`;

	// Reported: the 1.0 (request, response) signature on the entry point.
	function onRequest(request, response) {
		response.write(format(request, "x"));
	}

	return {
		onRequest,
		// Not reported: not an entry point of a Suitelet.
		helper: (a, b) => log.debug({ title: a, details: b }),
	};
});
