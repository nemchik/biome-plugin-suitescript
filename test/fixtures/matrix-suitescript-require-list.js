// Matrix: a file that loads an N/ module with require([...]) is SuiteScript. Its only module
// is a top-level require, which is requireDefine's: it is not a library.
require(['N/currentRecord'], (currentRecord) => {
	addNote({ form: currentRecord.get() }, () => {});
});

function addNote(context, save) {
	try {
		save();
	} catch (e) {
		if (e instanceof Error) throw e;
	}
	context.form.addField({ id: 'note', label: 'Note', type: 'text' });
}
