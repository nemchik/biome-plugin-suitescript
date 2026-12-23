/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
define(["N/log"], (log) => {
	// The module does not return it, so `get` is only its own name: its second parameter is not
	// reported, and the headers it logs are.
	const get = (params, extra) => {
		const { request } = params;
		log.debug("Headers", request.headers);
		return extra;
	};
	// Not reported: the script calls it with a second argument.
	const load = (params, columns) => ({ columns, params });
	// Reported: the script calls it, but with one argument.
	const read = (params, columns) => ({ columns, params });
	const post = (body) => [load(body, ["a"]), read(body), get(body)];
	// Not reported: a member of an object the module does not return.
	const client = { post: (url, options) => ({ options, url }) };
	client.post("a", {});
	return { delete: read, post, put: load };
});
