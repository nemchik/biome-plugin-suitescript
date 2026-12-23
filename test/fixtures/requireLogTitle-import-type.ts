// A type-only import of N/log loads nothing, so `log` is still the global (#272).
import type * as logTypes from 'N/log';
import * as runtime from 'N/runtime';

export type Options = logTypes.LogOptions;
export const run = () => {
	log.debug('', runtime.envType);
	log.debug('title');
};
