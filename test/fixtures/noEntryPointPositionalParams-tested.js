/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Reported: the script only tests the returned object and its members, and reads its keys.
define(["N/log"], (log) => {
	const handlers = {
		onRequest(request, response) {
			response.write("x");
		},
	};
	if (!handlers || handlers === null || !("onRequest" in handlers)) log.debug({ title: "none" });
	if (typeof handlers.onRequest === "function") log.debug({ title: String(Object.keys(handlers).length) });
	if (handlers.onRequest) log.debug({ title: "found" });
	return handlers;
});
