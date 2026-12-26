// Matrix: the require that a define behind a check lists loads an N/ module.
if (typeof define === 'function') {
	define(['exports', 'require'], (exports, require) => {
		exports.record = require('N/record');
		exports.addNote = addNote;
	});
}

function addNote(context, save) {
	try {
		save();
	} catch (e) {
		if (e instanceof Error) throw e;
	}
	context.form.addField({ id: 'note', label: 'Note', type: 'text' });
}
