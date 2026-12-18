/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 */
// map alone is generic, so inference sees a library; the tag requires getInputData.
define([], () => ({
	map(context) {},
}));
