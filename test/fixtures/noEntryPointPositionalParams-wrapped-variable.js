/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Not reported: a wrapper gets the variable that holds the object.
define(["./wrap"], (wrap) => {
	const handlers = {};
	handlers.onRequest = (request, response) => response.write("x");
	const copy = handlers;
	return wrap(copy);
});
