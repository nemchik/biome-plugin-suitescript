// The amdefine idiom, for Node: NetSuite has a define, so it never runs the branch, and
// the call is NetSuite's. requireEntryPoint reports it (#345).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
if (typeof define !== "function") {
	var define = require("amdefine")(module);
}
define([], () => ({ helper: 1 }));
