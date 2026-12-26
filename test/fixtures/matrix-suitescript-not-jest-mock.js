// Matrix: a string that names an N/ module and loads nothing.
jest.mock('N/record', () => ({ load: jest.fn() }), { virtual: true });

function addNote(context, save) {
	try {
		save();
	} catch (e) {
		if (e instanceof Error) throw e;
	}
	context.form.addField({ id: 'note', label: 'Note', type: 'text' });
}

addNote({}, () => {});
