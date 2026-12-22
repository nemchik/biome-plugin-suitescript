// Not a SuiteScript module: shared code that may run outside NetSuite.
export function hash(value) {
	log.debug(util.inspect(value));
	return crypto.createHash('sha256').update(value).digest('hex');
}
