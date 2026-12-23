// ES matrix (#271): `import type` loads nothing, `import { type X }` loads its module
// only under verbatimModuleSyntax, and type-only exports are not entry points. Nothing
// is reported.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import type { EntryPoints } from 'N/types';
import { type Record } from 'N/record';
import type * as search from 'N/search';

export type Context = EntryPoints.Suitelet.onRequestContext;
export interface Holder {
	record: Record;
	search: typeof search;
}
export type { Record };

export const onRequest = (context: Context) => context.response.write('ok');
