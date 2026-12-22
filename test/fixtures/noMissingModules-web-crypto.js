// The browser's Web Crypto members are never N/crypto's, nor is a name that can't be read.
/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
define([], () => {
	const pageInit = async (context) => {
		const { subtle } = crypto;
		const bytes = crypto.getRandomValues(new Uint8Array(8));
		await crypto.subtle.digest('SHA-256', bytes);
		await subtle.digest('SHA-256', bytes);
		return [crypto.randomUUID(), crypto[context.name], globalThis.crypto];
	};
	return { pageInit };
});
