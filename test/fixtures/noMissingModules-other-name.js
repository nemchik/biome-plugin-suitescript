// The modules are loaded under other names. log and util still work, since they are
// globals and the file names both dependencies; crypto does not exist on the server.
define(['N/crypto', 'N/log', 'N/util'], (nsCrypto, logger, nsUtil) => {
	logger.debug('t', nsUtil.isArray([]));
	log.debug('t', util.isArray([]));
	return { good: () => nsCrypto.createHash({}), bad: () => crypto.createHash({}) };
});
