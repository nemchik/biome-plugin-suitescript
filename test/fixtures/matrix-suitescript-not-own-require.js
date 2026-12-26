// Matrix: a require of the file's own loads nothing from NetSuite.
const require = (name) => ({ name });
const record = require('N/record');

function addNote(context, save) {
	try {
		save();
	} catch (e) {
		if (e instanceof Error) throw e;
	}
	context.form.addField({ id: 'note', label: 'Note', type: 'text' });
}

addNote(record, () => {});
