// ES matrix (#346): a namespace's own name hides an import or the global, dotted too. A
// type of that name hides nothing.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import * as search from 'N/search';
import * as record from 'N/record';
import * as query from 'N/query';

namespace log {
	export const debug = (title: string) => title;
}
log.debug('not NetSuite');

namespace Local {
	export namespace query {
		export const load = (id: number) => id;
	}
	query.load(1);
	export namespace record.inner {
		export const id = 1;
	}
	record.load({});
	interface search {
		id: number;
	}
	search.create({ type: 'customer' }); // reported
}

export const onRequest = () => [Local, search, record, query];
