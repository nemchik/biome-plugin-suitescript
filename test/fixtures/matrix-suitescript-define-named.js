// Matrix: a helper inside a factory given by name, in an untagged file (#402).
define(['N/log'], main);

function main(log) {
	const addNote = (context, save) => {
		try {
			save();
		} catch (e) {
			if (e instanceof Error) log.error('save', e);
		}
		context.form.addField({ id: 'note', label: 'Note', type: 'text' });
	};
	return { addNote };
}
