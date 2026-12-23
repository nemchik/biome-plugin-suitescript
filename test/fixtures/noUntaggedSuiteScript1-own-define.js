// A top-level call to the file's own define counts as a SuiteScript 2 wrapper, since it may be
// NetSuite's: no finding (#345).
function define(name) {
	return nlapiGetFieldValue(name);
}
define("entity");
