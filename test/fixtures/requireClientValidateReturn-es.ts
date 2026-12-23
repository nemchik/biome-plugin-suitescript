/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
import type { EntryPoints } from "N/types";
import * as log from "N/log";

// Reported: a type on the return does not add a value.
export const validateField: EntryPoints.Client.validateField = (
	context,
): boolean => {
	if (context.fieldId) return true;
};
// Not reported: an overload has no body, and the implementation always returns.
export function validateLine(context: { sublistId: string }): boolean;
export function validateLine(context: { sublistId: string }) {
	const fail = (message: string): never => {
		throw new Error(message);
	};
	if (context.sublistId) return true as boolean;
	fail("no sublist");
}
// Reported.
export function saveRecord(context: EntryPoints.Client.saveRecordContext) {
	try {
		return !!context.currentRecord;
	} catch (e: unknown) {
		log.error("save", e);
	}
}
