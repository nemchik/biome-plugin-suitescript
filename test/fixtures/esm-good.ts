// ES matrix (#271): a working TypeScript Suitelet. minimal reports nothing.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import type { EntryPoints } from 'N/types';
import * as record from 'N/record';
import { lookupFields } from 'N/search';
import * as search from 'N/search';

const column = search.createColumn({ name: 'email' });

export function onRequest(context: EntryPoints.Suitelet.onRequestContext) {
	const rec = record.create({ type: 'salesorder' });
	context.response.write(JSON.stringify([rec, column, lookupFields]));
}
