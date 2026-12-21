// ES matrix (#271): governed calls that may not run (try, if) or that run later (in a
// function, a default-exported function, a class method). minimal reports none.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import * as record from 'N/record';
import { load } from 'N/search';

try {
	record.create({ type: 'salesorder' });
} catch (e) {}
if (Math.random() > 1) load({ id: 'customsearch1' });

export function onRequest() {
	return record.create({ type: 'salesorder' });
}

export default function later() {
	return load({ id: 'customsearch1' });
}

export class Reader {
	read() {
		return load({ id: 'customsearch1' });
	}
}
