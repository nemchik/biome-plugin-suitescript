// Another server script type, with function expressions: a failure while loading
// verified for one server script type counts for every one (ADR 0016).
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
