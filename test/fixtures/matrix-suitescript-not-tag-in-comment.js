// Matrix: a tag outside a JSDoc block is no tag.
/*
 * @NApiVersion 2.1
 */
// @NScriptType UserEventScript
const tag = '/** @NApiVersion 2.1 */';

function addNote(context, save) {
	try {
		save();
	} catch (e) {
		if (e instanceof Error) throw e;
	}
	context.form.addField({ id: 'note', label: 'Note', type: 'text' });
}

addNote(tag, () => {});
