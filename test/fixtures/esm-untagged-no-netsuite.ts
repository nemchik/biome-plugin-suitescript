// ES matrix (#271): an untagged module with no N/ import is not SuiteScript: nothing at
// its module scope is read.
import { helper } from './helper';

log.debug('loaded', helper);

export function value() {
	return helper;
}
