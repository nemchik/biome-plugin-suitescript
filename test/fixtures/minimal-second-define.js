// NetSuite runs only the first define (docs/verification/results/unrunnable-entry-scripts.md).
// Nothing was verified about the second, so the minimal rules leave it to the originals.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([], () => {
	const onRequest = () => {};
	return { onRequest };
});
define('named', ['N/record', 'N/bogus'], (record) => {
	const created = record.create({ type: 'customer' });
	return { other: created };
});
