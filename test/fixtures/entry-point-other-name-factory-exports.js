/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Reported: set on the `exports` a factory given by name receives.
const factory = (exports) => {
	const serve = (context, response) => {
		response.write(context.request.method);
	};
	exports.onRequest = serve;
};
define(["exports"], factory);
