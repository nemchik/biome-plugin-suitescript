// Matrix: every rule that asks agrees that a helper beside a guarded define with no N/ module is not.
if (typeof define === 'function') define([], () => ({ changed }));

// Each part is what one of the rules that ask reports.
function changed(context, response, results, rec) {
	context.form.addField({ id: 'note', label: 'Note', type: 'text' });
	context.form.clientScriptFileId = 1;
	context.form.clientScriptModulePath = './client';
	response.setHeader({ name: 'Server', value: 'x' });
	results.run().each((row) => {
		log.debug('row', row);
	});
	if (rec.findSublistLineWithValue({ fieldId: 'a', sublistId: 'item', value: 1 }) > 0) return;
	for (let i = 1; i <= rec.getLineCount({ sublistId: 'item' }); i++) {
		rec.getSublistValue({ fieldId: 'a', line: i, sublistId: 'item' });
	}
	try {
		rec.save();
	} catch (e) {
		if (e instanceof Error) throw e;
	}
	require('./other.js');
}
