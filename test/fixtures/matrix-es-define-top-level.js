// Matrix: a file that imports N/ and also calls define, with code at top level. The
// first define is the module NetSuite uses, so the top-level code is in no SuiteScript
// module, and the rules for code inside one leave it alone.
import search from 'N/search';

log.debug('loaded', search.Type.CUSTOMER);
util.each([], () => {});

define([], () => {
	function onRequest(context) {
		context.response.write('ok');
	}
	return { onRequest };
});
