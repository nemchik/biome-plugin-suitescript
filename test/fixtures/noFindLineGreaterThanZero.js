/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define(['N/log'], (log) => {
	const beforeSubmit = (context) => {
		const rec = context.newRecord;
		const options = { sublistId: 'item', fieldId: 'item', value: '233' };

		// Reported: line 0 is a match.
		if (rec.findSublistLineWithValue(options) > 0) log.debug({ title: 'found', details: 1 });
		const line = rec.findSublistLineWithValue(options);
		if (line > 0) log.debug({ title: 'found', details: line });
		if (line >= 1) log.debug({ title: 'found', details: line });
		if (0 < line) log.debug({ title: 'found', details: line });
		if (line <= 0) log.debug({ title: 'missing', details: line });
		if (line < 1) log.debug({ title: 'missing', details: line });

		// Not reported: -1 means not found.
		if (line >= 0) log.debug({ title: 'found', details: line });
		if (line > -1) log.debug({ title: 'found', details: line });
		if (line !== -1) log.debug({ title: 'found', details: line });
		if (line < 0) log.debug({ title: 'missing', details: line });
		// Not reported: not a findSublistLineWithValue result.
		const count = rec.getLineCount({ sublistId: 'item' });
		if (count > 0) log.debug({ title: 'lines', details: count });
		// Not reported: reassigned, so its value is not known.
		let other = rec.findSublistLineWithValue(options);
		other += 1;
		if (other > 0) log.debug({ title: 'found', details: other });
	};
	return { beforeSubmit };
});
