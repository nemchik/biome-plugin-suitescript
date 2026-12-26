// Matrix: an ES module that re-exports an N/ module is SuiteScript.
export { load } from 'N/record';
export { addNote };

function addNote(context, save) {
	try {
		save();
	} catch (e) {
		if (e instanceof Error) throw e;
	}
	context.form.addField({ id: 'note', label: 'Note', type: 'text' });
}
