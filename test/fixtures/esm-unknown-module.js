// ES matrix (#271): a made-up N/ module imported by a tagged JavaScript ES module.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import * as bogus from 'N/bogus';

export const onRequest = () => bogus;
