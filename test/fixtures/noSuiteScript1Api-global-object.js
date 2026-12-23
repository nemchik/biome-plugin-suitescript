/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
// A 1.0 name read from a global object is reported here: Biome's noUndeclaredVariables
// sees only `window` or `globalThis`. A bare name is Biome's to report.
define([], () => {
	const pageInit = () => {
		window.nlapiSetFieldValue("memo", "x");
		globalThis.nlapiGetFieldValue("memo");
		self.nlapiLogExecution("DEBUG", "x", "y");
		top.nlapiGetContext();
		new window.nlobjSearchFilter("entity", null, "is", 1);
		if (window.nlapiGetUser) window.nlapiGetUser();
		if (typeof window.nlapiGetRole === "function") run();
		nlapiSetFieldValue("memo", "x");
		new nlobjSearchColumn("internalid");
		if (typeof nlapiGetRole === "function") run();
		legacy.nlapiGetRole();
	};
	return { pageInit };
});
