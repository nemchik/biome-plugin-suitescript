// In an ES module a `var define;` with no value is a variable of the file's own, not NetSuite's
// global: requireEntryPoint has no finding (#345).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import "./setup";
var define;
define = (deps, factory) => factory(...deps);
define([], () => ({ helper: 1 }));
export const onRequest = () => {};
