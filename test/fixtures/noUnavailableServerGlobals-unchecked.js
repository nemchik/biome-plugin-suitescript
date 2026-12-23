/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// A check that throws itself, checks something else, or lets the missing case through. Each
// line with a comment is reported once.
define([], () => {
	const a = !b;
	const b = !a;
	const onRequest = () => {
		if (window) window.close(); // the check throws, so its use is not reported too
		const url = document && document.title; // the same
		window?.close(); // ?. does not help a name that is not declared
		const type = typeof window.location; // reads a member of window
		if (window.fetch) fetch('a'); // window
		if (typeof fetch === 'undefined') fetch('b'); // only where it is missing
		if (typeof fetch !== 'undefined') log.debug('t', 'd');
		else fetch('c'); // the same
		typeof fetch !== 'undefined' || fetch('d'); // the same
		typeof fetch === 'function' ? 0 : fetch('e'); // the same
		if (typeof fetch !== 'undefined' || type) fetch('f'); // type alone gets here
		if (typeof fetch !== undefined) fetch('g'); // always true
		if (typeof alert !== 'undefined') fetch('h'); // a name the server has
		if (typeof fetch && fetch('i')) return; // a type is never empty
		if (a) fetch('j'); // not a check
		if (typeof fetch === 'undefined') log.debug('t', 'd');
		fetch('k'); // the check does not leave
		try {
			fetch('l'); // caught, but still missing
		} catch {}
		const global = type ?? process; // not a check
		return global;
	};
	return { onRequest };
});
