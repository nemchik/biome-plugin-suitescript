// An ES module is 2.1 at least (Biome's noUndeclaredVariables reports the 1.0 call).
import log from 'N/log';

export const execute = () => {
	nlapiLogExecution('DEBUG', 'x', 1);
	log.debug({ title: 'x' });
};
