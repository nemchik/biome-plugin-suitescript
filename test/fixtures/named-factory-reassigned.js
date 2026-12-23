/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Not reported: the function declaration's name is assigned again.
function factory() {
	return { handleRequest: () => true };
}
[factory] = [() => ({ onRequest: (context) => context.response.write("ok") })];
define([], factory);
