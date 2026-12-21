// Matrix: a tagged user event script as an ES module with no N/ import. The valid tag
// makes it SuiteScript, so the rules for code inside a SuiteScript module check it.
/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
export function beforeSubmit(context) {
	const rec = context.newRecord;
	const options = { sublistId: 'item', fieldId: 'item', value: '233' };
	if (rec.findSublistLineWithValue(options) > 0) log.debug('found', 'first line skipped');
	if (Array.isArray(options.value)) util.each([], () => {});
}
