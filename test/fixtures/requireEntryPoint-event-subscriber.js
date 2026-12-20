// requireEntryPoint: an EventSubscriber that returns `onEvent`. NetSuite refuses one that
// returns `handle`, the name src/lib/script-types.ts lists
// (docs/verification/results/nscripttype-value-case.md), so its real entry point names
// are unverified and requireEntryPoint does not report the type.
/**
 * @NApiVersion 2.1
 * @NScriptType EventSubscriber
 */
define([], () => ({
	onEvent(context) {},
}));
