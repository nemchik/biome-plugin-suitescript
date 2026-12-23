// The file imports its own define, so nothing says whose define the call is:
// requireEntryPoint has no finding (#345).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import { define } from "./my-define.js";
define([], () => ({ helper: 1 }));
export const onRequest = () => {};
