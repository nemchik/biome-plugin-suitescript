// ES matrix (#271): a class static block runs when the module loads.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import { lookupFields } from 'N/search';

class Loader {
	static {
		lookupFields({ type: 'customer', id: 1, columns: ['email'] });
	}
}

export const onRequest = () => Loader;
