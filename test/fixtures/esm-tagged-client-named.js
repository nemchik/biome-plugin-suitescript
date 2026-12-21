// ES matrix (#271): a tagged client script calls a governed API through a named import
// at module scope.
/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
import { load } from 'N/record';

const rec = load({ type: 'salesorder', id: 1 });

export function pageInit() {
	return rec;
}
