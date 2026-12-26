// Matrix: a file that imports N/ and also calls define, with code at top level. The
// first define is the module NetSuite uses, but the whole file is SuiteScript, so the rules
// that check only SuiteScript check the top-level code too.
import search from 'N/search';

log.debug('loaded', search.Type.CUSTOMER);
util.each([], () => {});

define([], () => {
	function onRequest(context) {
		context.response.write('ok');
	}
	return { onRequest };
});
