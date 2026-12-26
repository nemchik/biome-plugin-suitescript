// Matrix: an ES module that imports an N/ module is SuiteScript.
import * as record from 'N/record';

function addNote(context, save) {
	try {
		save();
	} catch (e) {
		if (e instanceof Error) throw e;
	}
	context.form.addField({ id: 'note', label: 'Note', type: 'text' });
}

export const load = (id) => record.load({ id, type: 'customer' });
export { addNote };
