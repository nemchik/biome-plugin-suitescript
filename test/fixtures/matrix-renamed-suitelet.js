// Matrix: a tagged Suitelet that returns its function under another name.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(['N/log', 'N/record'], (log, record) => {
	const serve = (context, response) => {
		record.delete({ type: 'customer', id: context.request.parameters.id });
		log.debug({ title: 'request', details: context.request.headers });
		response.write('done');
	};
	return { onRequest: serve };
});
