// Matrix: a define of the file's own is not NetSuite's.
const define = (names, factory) => factory(...names);
define(['N/record'], (record) => ({ addNote, record }));

function addNote(context, save) {
	try {
		save();
	} catch (e) {
		if (e instanceof Error) throw e;
	}
	context.form.addField({ id: 'note', label: 'Note', type: 'text' });
}
