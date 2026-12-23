// The file has its own define, so nothing says which module `logger` holds. It may be N/log:
// noStackInResponse has no finding for the logged text, and one for the text `post` sends (#345).
/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
define(["N/log"], (logger) => {
	const get = (request) => {
		try {
			return request.run();
		} catch (e) {
			return { logged: logger.error({ title: "get", details: "Failed: " + e }) };
		}
	};
	const post = (request) => {
		try {
			return request.run();
		} catch (e) {
			return { sent: "Failed: " + e };
		}
	};
	return { get, post };
});
const each = (define) => define;
