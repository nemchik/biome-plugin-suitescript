// ES matrix (#271): a destructured export hides its names: not reported.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import * as runtime from 'N/runtime';
import { handlers } from './handlers';

export const { onRequest } = handlers;
export const script = () => runtime.getCurrentScript();
