/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
// The handlers come from a factory, so nothing can be inferred: the tag decides.
define(["N/file", "N/log", "./handlers"], (file, log, makeHandlers) => {
	log.debug({ title: "loaded" });
	const handlers = makeHandlers();
	return handlers;
});
