/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Code behind a check that is false on a server, because the server lacks the name checked:
// no name in it is reported, whichever name the check is for.
define([], () => {
	const isBrowser = typeof window !== 'undefined';
	const canStore = isBrowser && typeof localStorage === 'object';
	const branches = () => {
		if (typeof window !== 'undefined') document.title = 'x';
		if (typeof window === 'object') {
			const go = () => fetch(location.href);
			go();
		}
		if (typeof window === 'undefined') log.debug('t', 'd');
		else document.title = 'x';
		if (!(typeof window === 'undefined')) document.title = 'x';
		if (typeof window !== 'undefined' && typeof alert !== 'undefined') document.title = 'x';
		if (typeof window !== 'undefined' || typeof document !== 'undefined') console.log('x');
		if (typeof process === 'object') console.log(Buffer.from('x'));
		if (typeof crypto !== 'undefined') fetch('x');
		if (globalThis.window) document.title = 'x';
		if ('window' in globalThis) document.title = 'x';
		if (isBrowser) document.title = 'x';
		if (canStore) sessionStorage.clear();
		if (!isBrowser) log.debug('t', 'd');
		else document.title = 'x';
	};
	const expressions = () => [
		typeof window !== 'undefined' && document.title,
		typeof window === 'undefined' || document.title,
		typeof window === 'undefined' ? null : document.title,
		isBrowser ? document.title : null,
		!isBrowser || document.title,
	];
	const earlyReturn = () => {
		if (!isBrowser) return null;
		start();
		return document.title;
		function start() {
			fetch('x');
		}
	};
	const earlyThrow = () => {
		if (typeof window === 'undefined') {
			throw new Error('no window');
		}
		document.title = 'x';
	};
	const onRequest = () => [branches, expressions, earlyReturn, earlyThrow];
	return { onRequest };
});
