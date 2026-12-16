/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/record"], (record) => {
	const onRequest = (context) => {
		try {
			record.load({ type: "customer", id: context.request.parameters.id });
		} catch (e) {
			// Reported: a stack written to the response.
			context.response.write({ output: e.stack });
			context.response.writeLine({ output: `Failed: ${e.stack}` });
			// Not reported: logging the stack is allowed (C-024), and a return is not a response here.
			log.error({ title: "onRequest", details: e.stack });
			return e.stack;
		}
	};

	return { onRequest };
});
