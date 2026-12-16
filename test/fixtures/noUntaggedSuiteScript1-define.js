// A define() wrapper means a 2.x module (noSuiteScript1Api reports the 1.0 call).
define(['N/record'], (record) => {
	const afterSubmit = () => {
		nlapiLogExecution('DEBUG', 'x', 1);
	};
	return { afterSubmit };
});
