/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
define([], () => {
	// Reported: only a comment, wherever it is in the body.
	const pageInit = (context) => {
		// nothing to do yet
	};
	function fieldChanged(context) { /* nothing to do yet */ }
	// Reported: Biome's noEmptyBlockStatements takes a comment right after the brace as the
	// body's and skips the function, so this rule does not.
	const postSourcing = () => {} // nothing to do yet
	// Not reported: these comments are not the body's, so noEmptyBlockStatements reports both.
	const lineInit = () => {}; // nothing to do yet
	const sublistChanged = (/* context */) => {};
	// Not reported: requireClientValidateReturn reports a validator with no value.
	const saveRecord = () => {
		// nothing to check yet
	};
	const validateField = () => {
		// nothing to check yet
	};
	const validateLine = () => {
		// nothing to check yet
	};
	function validateInsert() {
		/* nothing to check yet */
	}
	// Async, which requireClientValidateReturn reports as such.
	async function validateDelete() {
		// nothing to check yet
	}
	return {
		fieldChanged,
		lineInit,
		// Not reported: a statement, even an empty one, is not a comment.
		localizationContextEnter() {
			// an empty statement
			;
		},
		pageInit,
		postSourcing,
		saveRecord,
		sublistChanged,
		validateDelete,
		validateField,
		validateInsert,
		validateLine,
	};
});
