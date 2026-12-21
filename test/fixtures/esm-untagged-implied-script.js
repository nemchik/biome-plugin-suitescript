// ES matrix (#271): an untagged module whose exports imply a Suitelet. Its type is only
// implied, so minimal leaves it alone; the governed call is noModuleScopeApiCalls'.
import * as record from 'N/record';

const rec = record.create({ type: 'salesorder' });

export function onRequest() {
	return rec;
}
