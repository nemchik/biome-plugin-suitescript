// ES matrix (#271): governed calls through named imports at module scope, plain and
// renamed, and `.promise`. swc compiles each to `(0, _module.member)(...)`.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import { create, load as loadRecord } from 'N/record';
import { lookupFields } from 'N/search';

const a = create({ type: 'salesorder' });
const b = loadRecord({ type: 'salesorder', id: 1 });
const c = lookupFields.promise({ type: 'customer', id: 1, columns: ['email'] });

export const onRequest = () => [a, b, c];
