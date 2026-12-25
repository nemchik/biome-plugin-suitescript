/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Not reported: `const s = search` is N/search (#384).
define(["N/search"], (search) => {
	const s = search;
	const onRequest = (context) => {
		context.response.write({ output: String(s.createColumn({ name: "entity" })) });
	};
	return { onRequest };
});
