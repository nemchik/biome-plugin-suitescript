/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(['N/log', 'N/record'], (log, record) => {
	const onRequest = (context) => {
		try {
			record.load({ type: record.Type.CUSTOMER, id: context.request.parameters.id });
		} catch (e) {
			// Reported: a SuiteScriptError is not an Error.
			if (e instanceof Error) log.error({ title: 'failed', details: e.message });
			// Reported, negated too.
			const message = !(e instanceof Error) ? String(e) : e.message;
			log.error({ title: 'failed', details: message });
			// Left alone: `type` tells a SuiteScriptError apart.
			if (e.type === 'error.SuiteScriptError') log.error({ title: 'failed', details: e.message });
			// Left alone: another class, and a value that is not the caught one.
			if (e instanceof TypeError) log.error({ title: 'type error', details: e.message });
			const other = context.request.body;
			if (other instanceof Error) log.error({ title: 'other', details: other.message });
		}
		// Left alone: outside a catch.
		const value = context.request.body;
		if (value instanceof Error) log.error({ title: 'value', details: value.message });
	};
	return { onRequest };
});
