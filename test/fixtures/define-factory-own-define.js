// Nothing is reported: the file's own define, not NetSuite's.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
function define(modules, factory) {
	return factory(modules);
}
const factory = (modules) => modules;
define(["N/notReal", "N/currentRecord"], factory);
