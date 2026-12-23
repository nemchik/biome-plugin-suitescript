// #290: a compiler drops `export { x } from` when x is only a type, so it is left to
// noSuiteScript21OnlyModule. So is `export * as ns from`, conservatively: swc 1.16.31 and
// tsc 5.9.3 keep it, and `export { type X } from`, which `verbatimModuleSyntax` keeps, as
// for an import. An `export type` is always dropped: not reported.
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
