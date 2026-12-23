// A function under a type assertion only runs later too, so it hides no names, and the
// script returns no entry point (#359).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([], () => {
	const handlers: Record<string, () => void> = { helper: () => {} };
	handlers.onrequest = (() => handlers.helper()) as () => void;
	return handlers;
});
