// Matrix: a define inside a function that names no N/ module, in an untagged file, does not
// make the file SuiteScript (#402), so the rules that check only SuiteScript leave its factory
// alone too.
(function () {
	define(['./helper'], (helper) => {
		function save(rec) {
			if (rec.findSublistLineWithValue({ fieldId: 'item', sublistId: 'item', value: 1 }) > 0) return;
			try {
				helper.save(rec);
			} catch (e) {
				if (e instanceof Error) log.error('save', e);
			}
		}
		return { save };
	});
})();
