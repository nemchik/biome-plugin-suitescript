/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Not reported: a wrapper gets the object and may pass more arguments (#385).
define([], () => {
	const wrap = (o) => ({ onRequest: (c) => o.onRequest(c.request, c.response) });
	return wrap({
		onRequest(request, response) {
			response.write("x");
		},
	});
});
