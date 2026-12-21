// The q3b shape with no @NScriptType: the minimal rules never infer the type (ADR
// 0016), so noMultipleDefine reports the inner define.
define(['N/runtime'], (runtime) => {
	define([], () => ({ other: 1 }));
	const onRequest = () => runtime.getCurrentScript();
	return { onRequest };
});
