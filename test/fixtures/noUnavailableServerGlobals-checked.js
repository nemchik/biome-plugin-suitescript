/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Every use here is only reached after a check that the global exists: none is reported.
define([], () => {
	const hasWindow = typeof window !== 'undefined';
	const type = () => [typeof window, typeof (document), typeof process === 'object'];
	const branches = () => {
		if (typeof fetch !== 'undefined') fetch('a');
		if (typeof fetch === 'function') {
			fetch('b');
		}
		if ('undefined' != typeof fetch) fetch('c');
		if (typeof fetch === 'undefined') {
			return null;
		} else {
			fetch('d');
		}
		if (!(typeof fetch === 'undefined')) fetch('e');
		if (typeof fetch === 'undefined') log.debug('t', 'd');
		else if (true) fetch('f');
		if (typeof URL !== 'undefined' && typeof fetch !== 'undefined') fetch(new URL('g'));
		if (typeof URL === 'undefined' || typeof fetch === 'undefined') return null;
		return fetch(new URL('h'));
	};
	const expressions = () => [
		typeof process !== 'undefined' && process.env,
		typeof process === 'undefined' || process.env,
		typeof process === 'undefined' ? null : process.env,
		typeof process !== 'undefined' && process.env && process.env.HOME ? process.env.HOME : '',
		typeof performance < 'u' ? performance.now() : 0,
		typeof performance > 'u' ? 0 : performance.now(),
		'u' > typeof performance ? performance.now() : 0,
		typeof process !== 'undefined' ? { process } : {},
	];
	const viaGlobalObject = () => {
		if (globalThis.fetch) fetch('a');
		if (typeof globalThis.fetch === 'function') fetch('b');
		if ('fetch' in globalThis) fetch('c');
		if (!globalThis.fetch) return null;
		return fetch('d');
	};
	const viaConst = () => {
		if (!hasWindow) throw new Error('no window');
		return window.location;
	};
	const inLoop = (items) => {
		for (const item of items) {
			if (typeof structuredClone === 'undefined') {
				log.debug('t', 'd');
				continue;
			}
			structuredClone(item);
		}
		if (typeof setTimeout !== 'undefined') items.forEach((item) => setTimeout(() => item, 1));
	};
	const onRequest = () => [type, branches, expressions, viaGlobalObject, viaConst, inLoop];
	return { onRequest };
});
