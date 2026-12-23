/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
// A declared name is not undeclared, so a bare call is reported by neither rule. The same
// name on `window`, and a 1.0 method, still are.
import type { EntryPoints } from "N/types";

declare function nlapiGetFieldValue(name: string): string;
declare class nlobjRecord {
	getFieldValue(name: string): string;
}
declare const window: { nlapiGetFieldValue(name: string): string };

export const pageInit: EntryPoints.Client.pageInit = () => {
	nlapiGetFieldValue("entity");
	window.nlapiGetFieldValue("entity");
	new nlobjRecord().getFieldValue("entity");
};
