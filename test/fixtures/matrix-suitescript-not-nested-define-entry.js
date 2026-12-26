// Matrix: the same with an entry point returned. The first define still implies the script
// type, so both tags are reported missing. With either one, the file is SuiteScript.
(function () {
	define(['./helper'], (helper) => {
		function beforeSubmit(context) {
			try {
				helper.save(context.newRecord);
			} catch (e) {
				if (e instanceof Error) log.error('save', e);
			}
		}
		return { beforeSubmit };
	});
})();
