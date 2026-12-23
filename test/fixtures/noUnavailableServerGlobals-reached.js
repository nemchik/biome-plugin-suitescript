/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Code a server does reach. Each line with a comment is reported once.
define(['N/runtime'], (runtime) => {
	const isServer = typeof window === 'undefined';
	const branches = (event, self) => {
		if (typeof define !== 'undefined') document.title = 'a'; // the server has define
		if (typeof globalThis !== 'undefined') document.title = 'b'; // and globalThis
		if (typeof alert === 'function') document.title = 'c'; // and alert
		if (typeof log !== 'undefined') console.log('d'); // and log
		if (typeof window === 'undefined') console.log('e'); // the server's branch
		if (typeof window !== 'undefined') document.title = 'x';
		else console.log('f'); // the server's branch
		if (isServer) console.log('g'); // the server's branch
		if (isServer || document.title) log.debug('t', 'd');
		if (typeof window !== 'undefined' || event) fetch('h'); // event alone gets here
		if (typeof window !== 'undefined') document.title = 'x';
		fetch('i'); // after the branch
		if (event) fetch('j'); // a parameter, not the browser's event
		if (typeof event !== 'undefined') fetch('k'); // the same
		if (self.name) fetch('l'); // a member of a parameter
		if (runtime.window) fetch('m'); // a member of a module
		if (typeof window.document !== 'undefined') document.title = 'x'; // window throws
	};
	const bare = () => {
		if (window) document.title = 'x'; // window throws, so only it is reported
		if (window) log.debug('t', 'd'); // the same
		else console.log('n'); // and the branch without it
	};
	const hoisted = () => {
		if (typeof window === 'undefined') return onServer();
		return document.title;
		function onServer() {
			return fetch('o'); // called before the return
		}
	};
	const onRequest = () => [branches, bare, hoisted];
	return { onRequest };
});
