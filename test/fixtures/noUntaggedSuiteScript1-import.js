// An ES module is 2.1 at least (noSuiteScript1Api reports the 1.0 call).
import log from 'N/log';

export const execute = () => {
	nlapiLogExecution('DEBUG', 'x', 1);
	log.debug({ title: 'x' });
};
