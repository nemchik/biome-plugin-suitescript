// A call to the file's own define is no SuiteScript 2 wrapper: this is a 1.0 script (#345).
function define(name) {
	return nlapiGetFieldValue(name);
}
define("entity");
