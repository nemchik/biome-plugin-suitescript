// ES matrix (#346): a default export named `log` is the file's own, not the global.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import * as runtime from 'N/runtime';

log.debug('loading', 'now');

export const onRequest = () => runtime.envType;
export default function log() {}
log.debug = () => {};
