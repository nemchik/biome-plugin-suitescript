// An inner define with a non-empty dependency array: q3b's was empty, so this waits on
// a hand check and noMultipleDefine reports it.
/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define(['N/record'], function (record) {
	define(['N/search'], function (search) {
		return { search: search };
	});
	function beforeLoad() {
		return record;
	}
	return { beforeLoad: beforeLoad };
});
