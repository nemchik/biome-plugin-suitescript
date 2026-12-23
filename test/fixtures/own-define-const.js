// The file declares its own define, so the call is not NetSuite's: the file is an ES module
// that exports onRequest, and requireEntryPoint has no finding (#345).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
const define = (deps, factory) => factory(...deps);
define([], () => ({ helper: 1 }));
export const onRequest = () => {};
