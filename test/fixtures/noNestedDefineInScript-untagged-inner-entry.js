// The entry point returned only by the inner define, with no @NScriptType:
// noMultipleDefine reports the inner define.
define([], () => {
	define(['N/runtime'], (runtime) => {
		const onRequest = () => runtime.getCurrentScript();
		return { onRequest };
	});
});
