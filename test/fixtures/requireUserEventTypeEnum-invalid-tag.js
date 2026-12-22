/**
 * @NApiVersion 2.1
 * @NScriptType UserEvent
 */
// An invalid @NScriptType value (noUnsupportedScriptType reports it): the type is
// inferred from the entry points, so this is still a user event script.
define(['N/log'], (log) => {
	const beforeLoad = (context) => {
		// Reported.
		if (context.type === 'view') return;
		log.debug({ title: 'loaded', details: '' });
	};
	return { beforeLoad };
});
