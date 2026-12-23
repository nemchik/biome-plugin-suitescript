/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
// The define is given its factory by name (#286). What the factory returns is checked as
// an inline factory's is, and only a function it returns is an entry point.
define(["N/log"], factory);

function factory(log) {
	function pageInit(context) {
		// reported by noCommentOnlyEntryPoints
	}
	function saveRecord(context) { // reported by requireClientValidateReturn
		log.debug("save", context.currentRecord.id);
	}
	const checkField = (context) => { // reported by requireClientValidateReturn
		if (context.fieldId) return true;
	};
	// Not reported by either: the factory does not return them.
	function fieldChanged(context) { /* later */ }
	function validateLine(context) { /* later */ }
	return { pageInit, saveRecord, validateField: checkField };
}

// Not reported by either: outside the factory.
function postSourcing(context) { /* later */ }
