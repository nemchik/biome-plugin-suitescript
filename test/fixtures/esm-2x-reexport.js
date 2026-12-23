// ES matrix (#290): in JavaScript every re-export of a 2.1-only module is a `define`
// dependency of the build.
/**
 * @NApiVersion 2.x
 * @NScriptType Suitelet
 */
export * from 'N/llm';
export * as pgp from 'N/pgp';
export { documentToText } from 'N/documentCapture';

export const onRequest = () => 'ok';
