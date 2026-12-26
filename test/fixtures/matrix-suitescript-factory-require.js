// Matrix: the require that a define behind a check provides loads an N/ module.
if (typeof define === 'function') {
	define(function (require, exports) {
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
