// Matrix: an untagged Suitelet (inferred) in a .cjs file, with code at top level.
function fieldChanged() {}
define([], () => {
	function onRequest() {}
	console.log('server');
	window.alert('server');
	return { onRequest };
});
