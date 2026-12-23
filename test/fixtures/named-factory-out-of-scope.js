/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Not reported: the define cannot see the function that has its factory's name.
define([], factory);

function other() {
	function factory() {
		return { handleRequest: () => true };
	}
	return factory;
}
