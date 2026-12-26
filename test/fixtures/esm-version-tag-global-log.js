// ES matrix: an @NApiVersion tag makes an ES module with no N/ import SuiteScript, so its
// module scope is read. NetSuite refuses the global `log` there, in a library too.
/**
 * @NApiVersion 2.1
 */
import { helper } from './helper';

log.debug('loaded', helper);

export function value() {
	return helper;
}
