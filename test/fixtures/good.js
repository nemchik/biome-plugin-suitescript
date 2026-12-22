define(['N/log', 'N/record', './lib'], (log, record, lib) => {
	log.debug('title', 'details');
	return { pageInit: () => { /* empty */ } };
});
define(['N/search'], (search) => {
	const o = {};
	o.execute = () => { /* empty */ };
	return o;
});
