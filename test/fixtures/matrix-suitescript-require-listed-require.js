// Matrix: a require([...]) that lists require gives its callback RequireJS's own.
require(['require', 'N/currentRecord'], (require, currentRecord) => {
	addNote({ form: currentRecord.get() }, () => require('./other'));
});

function addNote(context, save) {
	try {
		save();
	} catch (e) {
		if (e instanceof Error) throw e;
	}
	context.form.addField({ id: 'note', label: 'Note', type: 'text' });
}
