// ES matrix (#271): a local module imported as `log` is not N/log, and a default
// import of an N/ module is not read as the module (its value depends on the build).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import log from './mylog';
import record from 'N/record';

log.debug('loading', 'now');
const rec = record.create({ type: 'salesorder' });

export const onRequest = () => rec;
