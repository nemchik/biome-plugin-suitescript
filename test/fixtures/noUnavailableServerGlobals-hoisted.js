/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Functions declared after an early exit that a server takes. A server calls one that
// something before the exit, or the exit, refers to. Each line with a comment is reported
// once.
define([], () => {
	const before = () => {
		helper();
		if (typeof window === 'undefined') return null;
		unreached();
		return document.title;
		function helper() {
			window.x = 1; // called before the exit
			next();
		}
		function next() {
			setTimeout(helper, 10); // called by a function called before the exit
		}
		function unreached() {
			fetch('x');
			again();
		}
		function again() {
			unreached();
			fetch('x');
		}
	};
	const stored = () => {
		const api = { execute };
		if (typeof window === 'undefined') return api;
		return document.title;
		function execute() {
			setTimeout(() => null, 10); // held by an object the exit returns
		}
	};
	const onRequest = () => [before, stored];
	return { onRequest };
});
