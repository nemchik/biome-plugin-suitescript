// A SuiteScript 1.0 user event script: no @NApiVersion, no define() or import.
function beforeSubmit(type) {
	var rec = nlapiGetNewRecord();
	var filters = [new nlobjSearchFilter('entity', null, 'is', rec.getId())];
	nlapiLogExecution('DEBUG', 'filters', filters.length);
}
