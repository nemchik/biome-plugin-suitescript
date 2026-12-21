// ES matrix (#271): a tagged Suitelet in JavaScript with `import`/`export` calls a
// governed API through a default import at module scope.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import search from 'N/search';

const found = search.lookupFields({ type: 'customer', id: 1, columns: ['email'] });

export function onRequest() {
	return found;
}
