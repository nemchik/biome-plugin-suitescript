// The file has its own define, which holds NetSuite's here. It is not read by its exports
// either, so requireEntryPoint has no finding (#345).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
const define = globalThis.define;
define([], () => ({ onRequest: () => {} }));
export const other = 1;
