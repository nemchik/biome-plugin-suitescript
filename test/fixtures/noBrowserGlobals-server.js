/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
// Each global the server-globals probe shows missing in a 2.1 server script.
define([], () => {
	const get = (context) => {
		const encoded = btoa(context.text);
		const decoded = atob(encoded);
		const bytes = Buffer.from(decoded);
		const utf8 = new TextEncoder().encode(decoded);
		const text = new TextDecoder().decode(utf8);
		const doc = new DOMParser().parseFromString(text, 'text/xml');
		const xml = new XMLSerializer().serializeToString(doc);
		const timeout = setTimeout(() => xml, 10);
		clearTimeout(timeout);
		const interval = setInterval(() => xml, 10);
		clearInterval(interval);
		queueMicrotask(() => xml);
		const copy = structuredClone(context);
		const url = new URL(context.url);
		return { bytes, copy, root: globalThis, url };
	};
	return { get };
});
