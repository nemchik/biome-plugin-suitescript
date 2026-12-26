// Matrix: a define whose result is assigned is not a statement of its own, so with no N/ module
// named, it does not make an untagged file SuiteScript.
var m = define(['./helper'], (helper) => {
	function save(rec) {
		try {
			helper.save(rec);
		} catch (e) {
			if (e instanceof Error) log.error('save', e);
		}
	}
	return { save };
});
