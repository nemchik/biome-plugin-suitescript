// An ambient declaration gives NetSuite's define a type and no code: the call is still
// NetSuite's, and requireEntryPoint reports it (#345).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
declare const define: (deps: string[], factory: () => unknown) => void;
define([], () => ({ helper: 1 }));
