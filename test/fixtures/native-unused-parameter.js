/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(['N/search', 'N/log', './setup'], (search, log, _setup) => {
	const onRequest = (context) => {
		log.debug('Method', context.request.method);
	};
	return { onRequest };
});
