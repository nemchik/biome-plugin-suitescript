/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// N/crypto's members are noMissingModules' to report; the browser's object is this rule's.
define([], () => {
	const onRequest = (context) => {
		crypto.createHash({ algorithm: crypto.HashAlg.SHA256 });
		const { createHmac } = crypto;
		crypto.subtle.digest('SHA-256', context);
		crypto.randomUUID();
		const web = crypto;
		context.use(crypto);
		return [createHmac, web, crypto[context.name]];
	};
	return { onRequest };
});
