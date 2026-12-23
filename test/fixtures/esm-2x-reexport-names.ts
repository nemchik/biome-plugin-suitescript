// ES matrix (#290): a TypeScript re-export by name may be dropped by the compiler, so it
// is left to noSuiteScript21OnlyModule. A type-only one is dropped by default: not reported.
/**
 * @NApiVersion 2.x
 * @NScriptType Suitelet
 */
export * as pgp from 'N/pgp';
export { documentToText } from 'N/documentCapture';
export type * from 'N/llm';
export type * as llmTypes from 'N/llm';
export type { Document } from 'N/llm';
export { type Collection } from 'N/dataStore';

export const onRequest = () => 'ok';
