// An ambient declaration types RequireJS's global define; it declares no local one, so
// the inner define is still an AMD define (q3b's shape) and noNestedDefineInScript
// reports it.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
declare function define(deps: string[], factory: (...modules: never[]) => unknown): void;

define([], () => {
	define([], () => ({ other: 1 }));
	const onRequest = () => 'ok';
	return { onRequest };
});
