// Matrix: a require of any other module loads nothing from NetSuite.
const form = require('./form');
require(['./other'], () => {});

function addNote(context, save) {
	try {
		save();
	} catch (e) {
		if (e instanceof Error) throw e;
	}
	context.form.addField({ id: 'note', label: 'Note', type: 'text' });
}

addNote(form, () => {});
