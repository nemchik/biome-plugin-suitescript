// ES matrix (#271): the refused uses that are not governed calls, through namespace
// and named imports: log calls, runtime.envType, record.Type in a 2.1 script.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import * as log from 'N/log';
import { audit } from 'N/log';
import { envType } from 'N/runtime';
import { Type } from 'N/record';
import * as search from 'N/search';

log.debug('loading', 'now');
audit('loading', 'now');
const env = envType;
const salesOrder = Type.SALES_ORDER;
const column = search.createColumn({ name: 'email' });

export const onRequest = () => [env, salesOrder, column];
