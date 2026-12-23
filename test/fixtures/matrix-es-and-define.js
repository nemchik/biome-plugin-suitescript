// Matrix: an untagged file with an N/ import, an empty ES onRequest export and a define
// returning pageInit. The file calls define, so NetSuite reads its first define: a
// client script, and the ES export is not an entry point.
import search from 'N/search';

export function onRequest() { /* empty */ }

define([], () => {
	function pageInit() {
		return search.Type.CUSTOMER;
	}
	return { pageInit };
});
