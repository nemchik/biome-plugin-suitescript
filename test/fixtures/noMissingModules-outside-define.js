// A tagged script is SuiteScript throughout: a factory and a helper declared outside the
// define are checked too.
/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 */
define(['N/record'], factory);

function factory(record) {
	return { execute: () => helper(record.Type.CUSTOMER) };
}

function helper(type) {
	log.debug('hash', crypto.createHash({ type }));
}
