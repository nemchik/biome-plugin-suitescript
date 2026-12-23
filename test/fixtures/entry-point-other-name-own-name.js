/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
define(["N/log"], (log) => {
	// Not reported: the module does not return it, so `get` is only its own name.
	const get = (params, extra) => {
		const { request } = params;
		log.debug("Headers", request.headers);
		return extra;
	};
	// Not reported: the script calls it with a second argument.
	const load = (params, columns) => ({ columns, params });
	// Reported: the script calls it, but with one argument.
	const read = (params, columns) => ({ columns, params });
	const post = (body) => [load(body, ["a"]), read(body), get(body, 1)];
	return { delete: read, post, put: load };
});
