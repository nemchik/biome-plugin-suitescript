/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import * as query from "N/query";

const search = require("N/query");
// Reported: an import, and a `require`, whatever the variable's name.
export function onRequest() {
	query.create({ type: "customer" }).createSort({});
	search.create({ type: "customer" }).createSort({});
}
