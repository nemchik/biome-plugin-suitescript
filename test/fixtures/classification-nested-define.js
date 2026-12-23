// The first define is not a top-level statement. It returns onRequest, so the file is a
// script whose type is inferred, for every rule. requireScriptType and
// requireApiVersion once looked only at top-level defines, unlike noRefusedModuleScopeCalls.
if (typeof define === 'function') {
	define(['N/search'], (search) => {
		const found = search.lookupFields({ type: 'customer', id: 1, columns: ['entityid'] });
		const onRequest = (context) => context.response.write(String(found));
		return { onRequest };
	});
}
