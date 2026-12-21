// ES matrix (#270, #271): in TypeScript, a side-effect import and an `export *` of
// N/types survive the build as define dependencies; a re-export with names may be
// dropped by the compiler, and `export type` loads nothing.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import 'N/types';
import * as runtime from 'N/runtime';
export * from 'N/types';
export * as ns from 'N/types';
export { EntryPoints } from 'N/types';
export type { EntryPoints as Points } from 'N/types';
export type * from 'N/types';

export const onRequest = () => runtime.getCurrentScript();
