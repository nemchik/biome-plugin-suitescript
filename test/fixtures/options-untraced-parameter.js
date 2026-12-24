/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Not reported: the entry point's parameter holds something else by then.
define(["./answers"], (answers) => {
	const onRequest = (context) => {
		context = answers.make();
		context.response.write({});
	};
	return { onRequest };
});
