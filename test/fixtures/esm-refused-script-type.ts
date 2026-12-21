// ES matrix (#271): a plug-in type NetSuite refuses for 2.1, in a TypeScript source.
/**
 * @NApiVersion 2.1
 * @NScriptType EmailCapturePlugin
 */
import * as runtime from 'N/runtime';

export const process = () => runtime.getCurrentScript();
