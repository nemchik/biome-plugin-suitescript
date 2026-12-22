// Matrix: an untagged Suitelet (inferred) in a .cjs file, with code at top level.
function fieldChanged() { /* empty */ }
define([], () => {
	function onRequest() { /* empty */ }
	console.log('server');
	window.alert('server');
	return { onRequest };
});
