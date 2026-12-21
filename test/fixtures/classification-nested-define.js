// The first define is not a top-level statement. It returns onRequest, so the file is a
// script whose type is inferred. noApiCallInDefine already read it so;
// requireScriptType and requireApiVersion looked only at top-level defines.
if (typeof define === 'function') {
	define(['N/search'], (search) => {
		const found = search.lookupFields({ type: 'customer', id: 1, columns: ['entityid'] });
		const onRequest = (context) => context.response.write(String(found));
		return { onRequest };
	});
}
