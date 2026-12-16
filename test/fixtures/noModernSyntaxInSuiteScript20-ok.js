/**
 * @NApiVersion 2.0
 * @NScriptType ScheduledScript
 */
define(['N/search'], function (search) {
	const LIMIT = 10;
	var options = { type: search.Type.CUSTOMER, limit: LIMIT, get size() { return LIMIT; } };
	function execute(context) {
		for (var key in options) {
			log.debug(key, options[key] || context);
		}
	}
	return { execute: execute };
});
