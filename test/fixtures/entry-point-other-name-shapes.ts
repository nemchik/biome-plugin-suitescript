/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
// Reported: type assertions around the function and the object, and a quoted key.
define([], () => {
	const doGet = (params: object, extra: string) => ({ extra, params });
	const doPost = (params: object, extra: string) => ({ extra, params });
	const script = { get: doGet as unknown } as Record<string, unknown>;
	script["post"] = doPost;
	return script satisfies object;
});
