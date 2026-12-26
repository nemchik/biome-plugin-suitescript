// Matrix: an ES module with no N/ import is SuiteScript by its tag, so its exports are read as
// entry points: a user event script whose @NScriptType is missing.
/**
 * @NApiVersion 2.1
 */
export function beforeLoad(context) {
	context.form.addField({ id: 'note', label: 'Note', type: 'text' });
}

export const save = (run) => {
	try {
		run();
	} catch (e) {
		if (e instanceof Error) throw e;
	}
};
