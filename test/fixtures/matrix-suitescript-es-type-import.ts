// Matrix: an ES module that imports only a type of an N/ module is SuiteScript.
import type { Form } from 'N/ui/serverWidget';

function addNote(context: { form: Form }, save: () => void) {
	try {
		save();
	} catch (e) {
		if (e instanceof Error) throw e;
	}
	context.form.addField({ id: 'note', label: 'Note', type: 'text' });
}

export { addNote };
