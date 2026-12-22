// A server script that forgot N/crypto, N/log and N/util: one finding each, on the
// first use, however often the file uses them.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(['N/record'], (record) => {
	const onRequest = (context) => {
		log.debug('start', context.request.method);
		const hash = crypto.createHash({ algorithm: crypto.HashAlg.SHA256 });
		util.each([1], (n) => hash.update({ input: `${n}` }));
		log.audit('type', record.Type.CUSTOMER);
		if (util.isString(context.request.body)) crypto.createHmac({});
	};
	return { onRequest };
});
