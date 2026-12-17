/**
 * @NApiVersion 2.0
 * @NScriptType Suitelet
 */
define([], function () {
	function get() {
		return 'not a RESTlet';
	}
	return {
		onRequest: function (context) {
			context.response.write(get());
		},
	};
});
