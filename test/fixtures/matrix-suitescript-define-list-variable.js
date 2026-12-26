// Matrix: the list of a define behind a check can be in a variable.
const modules = ['N/record'];
if (typeof define === 'function') {
	define(modules, (record) => ({ addNote, record }));
}

function addNote(context, save) {
	try {
		save();
	} catch (e) {
		if (e instanceof Error) throw e;
	}
	context.form.addField({ id: 'note', label: 'Note', type: 'text' });
}
