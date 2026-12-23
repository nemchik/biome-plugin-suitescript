// The same names in an ES module and in TypeScript (#346): a parameter in a type, a type
// signature or a function hides nothing, and a declaration in the call's own block does.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import * as search from 'N/search';
import { load } from 'N/record';

const run: (search: string) => string = (search) => search;
const read = (load: string): string => load;
const byName: { [search: string]: number } = {};
type Target = { set log(search: string) };
class Sized {
	constructor(log: string);
	constructor(size: unknown) {}
}
const s = search.create({ type: 'customer' }); // reported
const r = load({ type: 'customer', id: 1 }); // reported
const write = (log: Console): void => log.debug('a');
log.debug('loading', 'now'); // reported

{
	const { load } = { load: (id: number) => id };
	load(1);
	enum search {
		create = 1,
	}
	search.create({});
}

export const onRequest = (): Target[] => [Sized, run, read, byName, s, r, write];
