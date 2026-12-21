// Two defines: the first returns no entry point, a later one returns onRequest.
// NetSuite uses what the first define returns (noMultipleDefine, verified), so the file is
// a library. noApiCallInDefine already read it so; requireScriptType and the library
// messages of noOldApiVersion and noModernSyntaxInSuiteScript20 read the later define.
/**
 * @NApiVersion 2.0
 */
define(['N/search'], function (search) {
	var found = search.lookupFields({ type: 'customer', id: 1, columns: ['entityid'] });
	var format = (value) => String(value);
	return { found: found, format: format };
});
define([], function () {
	function onRequest(context) {
		context.response.write('ok');
	}
	return { onRequest: onRequest };
});
