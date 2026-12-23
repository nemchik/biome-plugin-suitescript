/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// A `const` arrow function, declared in a block around the define.
if (typeof define === "function") {
	const makeSuitelet = () => ({ handleRequest: () => true });
	define([], makeSuitelet);
}
