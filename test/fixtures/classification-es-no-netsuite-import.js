// An untagged ES module that exports a distinctive entry point but imports no N/ module.
// The rules that read the script side infer a scheduled script from its exports;
// requireScriptType, requireApiVersion and entryPoints count an ES module as a script
// only when it imports an N/ module.
export function execute() {
	console.log('ran');
	window.alert('done');
}
