// The first define passes its callback by name, so its returned names cannot be read;
// a later define returns onRequest. Only the first define is read, as NetSuite uses
// it, so the file implies no script type. Before, requireScriptType and
// requireApiVersion skipped the unreadable define and read the later one.
function factory() {
	return {};
}
define([], factory);
define([], function () {
	function onRequest(context) {
		context.response.write('ok');
	}
	return { onRequest: onRequest };
});
