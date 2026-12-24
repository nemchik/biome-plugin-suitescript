/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
define([], () => {
	// Not reported: a rest parameter is an empty array, not undefined (#385).
	const get = (params, ...rest) => rest.length;
	// Reported: the parameter before it is undefined.
	const post = (body, options, ...rest) => [options, rest];
	return { get, post };
});
