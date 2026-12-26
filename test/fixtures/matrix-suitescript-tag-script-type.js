// Matrix: an @NScriptType tag alone makes a file SuiteScript.
/**
 * @NScriptType UserEventScript
 */
function addNote(context, save) {
	try {
		save();
	} catch (e) {
		if (e instanceof Error) throw e;
	}
	context.form.addField({ id: 'note', label: 'Note', type: 'text' });
}
