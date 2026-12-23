// An untagged SuiteScript 1.0 client script gets one report, noUntaggedSuiteScript1's:
// not one for each call, method or error method.
function pageInit() {
	window.nlapiSetFieldValue("memo", "x");
	var rec = nlapiLoadRecord("customer", nlapiGetFieldValue("entity"));
	try {
		rec.setFieldValue("comments", rec.getLineItemCount("addressbook"));
		nlapiSubmitRecord(rec);
	} catch (e) {
		nlapiLogExecution("ERROR", e.getCode(), e.getDetails());
	}
}
