// Every crypto, log and util here is a local, a parameter or a module the file loads.
define(['./crypto', 'N/log', './helpers'], (crypto, log, util) => {
	const logTo = (log) => log.debug('t', 'd');
	function local() {
		const log = { debug: () => {} };
		log.debug('t', 'd');
		return crypto.createHash({});
	}
	for (const util of [{ each: () => {} }]) util.each([], () => {});
	log.debug('t', util.each);
	return { local, logTo };
});
