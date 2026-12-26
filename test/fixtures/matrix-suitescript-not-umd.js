// Matrix: UMD: a define behind a check with no N/ module also runs elsewhere.
(function (root, factory) {
	if (typeof define === 'function' && define.amd) {
		define(['./other'], factory);
	} else {
		root.notes = factory();
	}
})(this, function () {
	return { addNote };
});

function addNote(context, save) {
	try {
		save();
	} catch (e) {
		if (e instanceof Error) throw e;
	}
	context.form.addField({ id: 'note', label: 'Note', type: 'text' });
}
