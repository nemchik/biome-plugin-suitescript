// ES matrix (#271): a block-scoped local that hides an import is not the module.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import * as record from 'N/record';
import { lookupFields } from 'N/search';

{
	const record = { create: (o: object) => o };
	record.create({});
}
class Loader {
	static {
		const lookupFields = (o: object) => o;
		lookupFields({});
	}
}

export const onRequest = () => Loader;
