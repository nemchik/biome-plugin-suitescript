// Matrix: a tag's value only says which type, so an invalid one makes a file SuiteScript too.
/**
 * @NScriptType NotAScriptType
 */
function addNote(context, save) {
	try {
		save();
	} catch (e) {
		if (e instanceof Error) throw e;
	}
	context.form.addField({ id: 'note', label: 'Note', type: 'text' });
}
