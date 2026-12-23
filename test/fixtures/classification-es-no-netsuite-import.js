// An untagged ES module that exports a distinctive entry point but imports no N/ module.
// Only an ES module that imports N/ is SuiteScript, so no rule reads it as a script:
// the script-side rules once inferred a scheduled script from its exports, while
// requireScriptType, requireApiVersion and noInvalidEntryPoints did not.
export function execute() {
	console.log('ran');
	window.alert('done');
}
