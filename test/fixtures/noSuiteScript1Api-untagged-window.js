// Untagged, but no bare 1.0 name, so noUntaggedSuiteScript1 leaves the file alone and each
// use is reported.
function fieldChanged() {
	var entity = window.nlapiGetFieldValue("entity");
	window.nlapiSetFieldValue("memo", entity);
}
