// A governed call at a client script's module scope: NetSuite refused a client script's
// record for one (unrunnable-entry-scripts, sixth round).
/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
define(['N/record'], (record) => {
	const loaded = record.load({ type: 'customer', id: 1 });
	return { pageInit: () => loaded };
});
