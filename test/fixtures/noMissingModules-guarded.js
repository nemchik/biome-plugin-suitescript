// A checked use is still a use: without N/crypto the check is never true, so the hash is
// silently never made.
define([], () => ({
	hash: () => (typeof crypto !== 'undefined' ? crypto.createHash({}) : undefined),
	write: () => {
		if (typeof log !== 'undefined') log.debug('t', 'd');
	},
}));
