/**
 * @NApiVersion 2.x
 * @NScriptType Restlet
 */
// A RESTlet whose functions are returned under another name than their own.
function outside(params, extra) { // reported: declared outside the define that returns it
	return JSON.stringify({ params: params, extra: extra });
}
define(["N/record"], function (record) {
	function both(params, extra) { // reported once: it is `get` and `delete`
		return JSON.stringify(record.load({ type: "customer", id: params.id }));
	}
	var save = function (body, extra) { // reported: set on the returned object, through a copy
		try {
			return record.load({ type: "customer", id: body.id });
		} catch (e) {
			return e.stack;
		}
	};
	var copy = save;
	// Not reported: only an object the module does not return holds it.
	function helper(params, extra) {
		try {
			return JSON.stringify(record.load({ type: "customer", id: params.id }));
		} catch (e) {
			return e.stack;
		}
	}
	function inside() {
		// Not reported: this `get` is a variable of its own, not the returned one.
		var get = helper;
		return { get: helper, other: get };
	}
	// Not reported: assigned again, so what it holds is not known.
	var changing = function (params, extra) {
		return JSON.stringify(params);
	};
	changing = inside;
	var script = { get: both, delete: both, changing: changing };
	script.post = copy;
	script.put = outside;
	return script;
});
