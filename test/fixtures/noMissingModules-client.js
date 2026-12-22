// A client script: N/crypto is server-only, so loading it is no fix. The browser's own
// crypto object is fine, and stays unreported before and after.
/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
define([], () => {
	const pageInit = () => {
		const id = crypto.randomUUID();
		return crypto.createHash({ algorithm: crypto.HashAlg.SHA256, id });
	};
	return { pageInit };
});
