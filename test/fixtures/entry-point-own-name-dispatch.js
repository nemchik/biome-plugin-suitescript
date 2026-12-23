/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/log"], (log) => {
	// Reported: the entry point hands them its own context, and they log the request headers.
	const get = (context) => log.debug("Headers", context.request.headers);
	const post = (context) => log.debug("Headers", context.request.headers);
	const onRequest = (context) => (context.request.method === "GET" ? get(context) : post(context));
	return { onRequest };
});
