/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(['N/log'], (log) => {
	// Reported: AWS's documented example key id, and a URL that carries a password.
	const keyId = 'AKIAIOSFODNN7EXAMPLE';
	const endpoint = 'https://user:not-a-real-password@example.com/orders';
	// Reported too, though harmless: Biome's default threshold takes these for random strings.
	const list = 'https://system.netsuite.com/app/accounting/transactions/salesord.nl?id=123&whence=';
	const page = '/app/common/custom/custrecordentry.nl?rectype=145&id=';
	const helper = 'SalesOrderFulfillmentHelperService2Factory';
	// Not reported: script ids and log messages.
	const field = 'custrecord_integration_log_payload_json';
	const script = 'customscript_sales_order_update_ue';
	const onRequest = (context) => {
		log.error('Unable to load the customer record: missing internal id', list);
		log.debug('processSalesOrder.afterSubmit.lineItemUpdate', [page, helper, field]);
		context.response.write([keyId, endpoint, script].join());
	};
	return { onRequest };
});
