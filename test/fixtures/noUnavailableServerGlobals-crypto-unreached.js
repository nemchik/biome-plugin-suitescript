/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Behind a check that is false on a server, N/crypto's members are still noMissingModules'
// to report, and the browser's own members are nobody's.
define([], () => {
	const onRequest = () => {
		if (typeof crypto !== 'undefined') crypto.createHash({ algorithm: 'SHA256' });
		if (typeof window !== 'undefined') crypto.randomUUID();
	};
	return { onRequest };
});
