/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// The file gives itself a `window`, so a check of it hides nothing: `fetch` is reported.
if (typeof window === 'undefined') window = {};
define([], () => {
	const onRequest = () => {
		if (typeof window !== 'undefined') fetch('a');
	};
	return { onRequest };
});
