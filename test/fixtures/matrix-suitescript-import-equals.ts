// Matrix: TypeScript's import = require() of an N/ module is an import of it.
import record = require('N/record');

function addNote(context: any, save: () => void) {
	try {
		save();
	} catch (e) {
		if (e instanceof Error) throw e;
	}
	context.form.addField({ id: 'note', label: 'Note', type: 'text' });
}

export const load = (id: number) => record.load({ id, type: 'customer' });
export { addNote };
