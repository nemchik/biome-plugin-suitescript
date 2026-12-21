// Matrix: an untagged client script (inferred from its first define) with code at top
// level and in a later define.
window.alert('top');
function fieldChanged() {}
define([], () => {
	function pageInit() {}
	function validateField(context) {
		console.log(context.fieldId);
	}
	async function saveRecord() {
		return true;
	}
	return { pageInit, validateField, saveRecord };
});
define([], () => {
	function onRequest() {}
	console.log('later');
	window.alert('later');
	return { onRequest, fieldChanged };
});
