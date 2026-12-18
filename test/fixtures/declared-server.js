/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// The handlers come from a factory, so nothing can be inferred: the tag decides.
define(["N/currentRecord", "./handlers"], (currentRecord, makeHandlers) => {
	const title = document.title;
	const handlers = makeHandlers(title);
	return handlers;
});
