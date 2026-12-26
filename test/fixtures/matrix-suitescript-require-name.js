// Matrix: a file that loads an N/ module with require('N/...') is SuiteScript, and no library.
const record = require('N/record');

function addNote(context, save) {
	try {
		save();
	} catch (e) {
		if (e instanceof Error) throw e;
	}
	context.form.addField({ id: 'note', label: 'Note', type: 'text' });
}

const load = (id) => record.load({ id, type: 'customer' });
addNote(load(1), load);
