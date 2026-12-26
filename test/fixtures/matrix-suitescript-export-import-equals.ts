// Matrix: TypeScript's export import = require() of an N/ module is an import of it too.
export import record = require('N/record');

function addNote(context: any, save: () => void) {
	try {
		save();
	} catch (e) {
		if (e instanceof Error) throw e;
	}
	context.form.addField({ id: 'note', label: 'Note', type: 'text' });
}

export { addNote };
