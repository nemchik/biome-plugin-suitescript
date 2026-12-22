// N/crypto and N/log are loaded by a nested require and a later define, out of the first
// define's reach: its crypto is still missing, and its log is a global the file names.
define([], () => {
	require(['N/log'], (log) => log.debug('t', 'd'));
	return { run: () => log.debug('t', crypto.createHash({})) };
});
define(['N/crypto'], (crypto) => ({ hash: () => crypto.createHash({}) }));
