// Matrix: a helper beside a define with an inline factory is SuiteScript.
define([], () => ({ addNote }));

function addNote(context, save) {
	try {
		save();
	} catch (e) {
		if (e instanceof Error) throw e;
	}
	context.form.addField({ id: 'note', label: 'Note', type: 'text' });
}
