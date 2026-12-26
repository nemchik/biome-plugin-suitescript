// Matrix: an @NApiVersion tag alone makes a file SuiteScript.
/**
 * @NApiVersion 2.1
 */
function addNote(context, save) {
	try {
		save();
	} catch (e) {
		if (e instanceof Error) throw e;
	}
	context.form.addField({ id: 'note', label: 'Note', type: 'text' });
}
