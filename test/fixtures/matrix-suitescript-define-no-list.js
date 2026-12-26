// Matrix: a define with no dependency list is SuiteScript.
define(function (require, exports) {
	exports.addNote = addNote;
});

function addNote(context, save) {
	try {
		save();
	} catch (e) {
		if (e instanceof Error) throw e;
	}
	context.form.addField({ id: 'note', label: 'Note', type: 'text' });
}
