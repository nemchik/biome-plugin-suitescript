/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Reported: the entry point of a factory given by name, returned under another name.
const factory = () => {
	const serve = (context, response) => {
		response.write(context.request.method);
	};
	return { onRequest: serve };
};
define([], factory);
