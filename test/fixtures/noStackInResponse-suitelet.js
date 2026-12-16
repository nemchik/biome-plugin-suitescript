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
			// Reported: a serialised error carries its stack.
			context.response.write({ output: JSON.stringify(e) });
			// Not reported: a value that was not caught, and the message alone.
			const summary = { failed: true };
			context.response.write({ output: JSON.stringify(summary) });
			context.response.write({ output: JSON.stringify({ message: e.message }) });
			// Not reported: logging the stack is allowed (C-024), and a return is not a response here.
			log.error({ title: "onRequest", details: e.stack });
			return e.stack;
		}
	};

	return { onRequest };
});
