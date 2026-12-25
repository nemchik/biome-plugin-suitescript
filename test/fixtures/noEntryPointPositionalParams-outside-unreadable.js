/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Reported: the returned names cannot be read, and this may be one of them.
function onRequest(request, response) {
	response.write("x");
}
define([], () => Object.freeze({ onRequest }));
