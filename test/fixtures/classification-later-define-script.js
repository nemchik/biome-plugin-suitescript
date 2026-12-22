// Two defines: the first returns no entry point, a later one returns onRequest.
// NetSuite uses what the first define returns (noMultipleDefine, verified), so the file is
// a library for every rule, and code in the later define has no script side. Rules such
// as requireScriptType and the check for console once read the later define.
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
		console.log('sent');
	}
	return { onRequest: onRequest };
});
