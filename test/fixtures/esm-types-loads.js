// ES matrix (#270, #271): in JavaScript every import and re-export of N/types is a
// define dependency of the build.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import 'N/types';
import { EntryPoints } from 'N/types';
export * from 'N/types';
export * as ns from 'N/types';
export { EntryPoints as Points } from 'N/types';

export const onRequest = () => EntryPoints;
