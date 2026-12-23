// A string, a comment or a module path that says "define" does not make the file's own define
// NetSuite's: requireEntryPoint has no finding (#345).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
const own = require("./define");
const define = (deps, factory) => {
	// define calls the factory at once
	if (!factory) throw new Error("define needs a factory");
	return own(factory(...deps));
};
define([], () => ({ helper: 1 }));
export const onRequest = () => {};
