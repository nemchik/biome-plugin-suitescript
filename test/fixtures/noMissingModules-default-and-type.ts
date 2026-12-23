// A default import beside `type` specifiers is a value import, so N/log is loaded.
import logger, { type LogOptions } from 'N/log';

export const run = (options: LogOptions) => {
	logger.debug('t', options);
	log.debug('t', options);
};
