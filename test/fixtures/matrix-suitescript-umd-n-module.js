// Matrix: a define behind a check whose list names an N/ module is SuiteScript.
(function (root, factory) {
	if (typeof define === 'function' && define.amd) {
		define(['N/record'], factory);
	} else {
		root.notes = factory();
	}
})(this, function (record) {
	return { addNote, record };
});

function addNote(context, save) {
	try {
		save();
	} catch (e) {
		if (e instanceof Error) throw e;
	}
	context.form.addField({ id: 'note', label: 'Note', type: 'text' });
}
