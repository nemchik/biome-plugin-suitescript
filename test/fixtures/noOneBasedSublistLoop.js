/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define(['N/log'], (log) => {
	const beforeSubmit = (context) => {
		const rec = context.newRecord;
		const lineCount = rec.getLineCount({ sublistId: 'item' });

		// Reported: 1-based, as in SuiteScript 1.0.
		for (let i = 1; i <= lineCount; i++) {
			log.debug({ title: 'item', details: rec.getSublistValue({ sublistId: 'item', fieldId: 'item', line: i }) });
		}
		for (var j = 1; rec.getLineCount({ sublistId: 'item' }) >= j; j++) {
			rec.setSublistValue({ sublistId: 'item', fieldId: 'rate', line: j, value: 1 });
		}
		let k;
		for (k = 1; k <= rec.getLineCount({ sublistId: 'item' }); k++) {
			rec.removeLine({ sublistId: 'item', line: k });
		}

		// Not reported: 0-based.
		for (let i = 0; i < lineCount; i++) {
			rec.getSublistValue({ sublistId: 'item', fieldId: 'item', line: i });
		}
		// Not reported: 1-based counter, 0-based line.
		for (let i = 1; i <= lineCount; i++) {
			rec.getSublistValue({ sublistId: 'item', fieldId: 'item', line: i - 1 });
		}
		// Not reported: the bound is not a line count.
		const max = 3;
		for (let i = 1; i <= max; i++) {
			rec.getSublistValue({ sublistId: 'item', fieldId: 'item', line: i });
		}
		// Not reported: the count is reassigned, so its value is not known.
		let count = rec.getLineCount({ sublistId: 'item' });
		count -= 1;
		for (let i = 1; i <= count; i++) {
			rec.getSublistValue({ sublistId: 'item', fieldId: 'item', line: i });
		}
		// Not reported: no line option.
		for (let i = 1; i <= lineCount; i++) {
			log.debug({ title: 'line', details: i });
		}
	};
	return { beforeSubmit };
});
