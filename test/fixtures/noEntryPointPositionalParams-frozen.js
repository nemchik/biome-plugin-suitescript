/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Reported: `Object.freeze` gives the object back and calls nothing in it.
define([], () => {
	const handlers = {
		onRequest(request, response) {
			response.write("x");
		},
	};
	return Object.freeze(handlers);
});
