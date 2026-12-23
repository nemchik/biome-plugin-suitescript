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
			// Reported: a caught error turned into a string may carry its stack.
			context.response.write({ output: String(e) });
			context.response.write(`Failed: ${e}`);
			context.response.writeLine({ output: "Failed: " + e });
			context.response.write({ output: e.toString() });
			context.response.writeLine({ output: `Failed: ${e.toString()}` });
			// Not reported: a string made of something else, and a bare error (write throws).
			const id = context.request.parameters.id;
			context.response.write({ output: String(id) + `${id}` });
			context.response.write({ output: e });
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
