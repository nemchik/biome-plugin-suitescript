// An untagged client script whose validators are aliases or declared outside the define.
const saveRecord = (context) => { // reported
	if (context.currentRecord) return true;
};
define(["./checks"], (checks) => {
	const check = (context) => { // reported
		if (context.fieldId) return true;
	};
	const validateField = check;
	const validateLine = checks.line;
	return { saveRecord, validateField, validateLine };
});
