// The amdefine idiom, for Node. NetSuite has a define and never runs the branch, but the file
// declares one of its own, so requireEntryPoint has no finding (#345).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
if (typeof define !== "function") {
	var define = require("amdefine")(module);
}
define([], () => ({ helper: 1 }));
