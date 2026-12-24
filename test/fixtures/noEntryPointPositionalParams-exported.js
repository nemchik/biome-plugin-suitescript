/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
import * as record from "N/record";

// Reported: exported under their own names.
export const get = (params, options) => record.load({ type: options, id: params.id });
export function post(body, options) {
	return record.load({ type: options, id: body.id });
}
