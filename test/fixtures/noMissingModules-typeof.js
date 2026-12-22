// Asking whether a global or a member exists is not a use of it.
define([], () => ({
	hasCrypto: () => typeof crypto !== 'undefined' && typeof crypto.createHash === 'function',
	hasLog: () => typeof log !== 'undefined' && typeof (log.debug) === 'function',
	hasUtil: () => typeof util === 'object',
}));
