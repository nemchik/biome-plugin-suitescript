/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(['N/record', 'N/log'], (record, log) => {
	const onRequest = (context) => {
		const items = JSON.parse(context.request.body);
		if (items instanceof Array) {
			log.debug('Items', items.length);
		}
		for (const item of items) {
			const record = item.id;
			log.debug('Item', record);
		}
		try {
			record.submitFields({ type: 'customer', id: items[0], values: {} });
		} catch (_e) {}
	};
	return { onRequest };
});
