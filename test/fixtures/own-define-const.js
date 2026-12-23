// The file declares its own define, so nothing says whose define the call is:
// requireEntryPoint has no finding (#345).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
const define = (deps, factory) => factory(...deps);
define([], () => ({ helper: 1 }));
export const onRequest = () => {};
