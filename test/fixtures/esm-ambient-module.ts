// #290: a `declare module` block emits no code, so nothing in it is loaded. Only the made-up
// name is reported, by noUnknownModules, since the name itself is wrong.
/**
 * @NApiVersion 2.x
 * @NScriptType Suitelet
 */
declare module 'N/custom' {
	import * as pgp from 'N/pgp';
	export * from 'N/llm';
	export * from 'N/types';
	export * from 'N/bogus';
	export const key: typeof pgp;
}

export const onRequest = () => 'ok';
