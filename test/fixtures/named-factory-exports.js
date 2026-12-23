/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Not reported: a factory that is given `exports` may set its entry points there.
define(["exports"], factory);

function factory(exports) {
	exports.onRequest = (context) => context.response.write("ok");
}
