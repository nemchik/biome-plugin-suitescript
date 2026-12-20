/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// A TypeScript source with no `define` and a lazy `require` inside its entry point: the
// compiler wraps the module in a `define`, so the `require` runs when the entry point
// does, and NetSuite creates the script record. Neither requireDefineInScript nor
// noRequireInsteadOfDefine reports it.
import log from "N/log";

export const onRequest = (context) => {
	require(["N/record"], (record) => {
		log.debug({ title: "type", details: record.Type.SALES_ORDER });
	});
	context.response.write("ok");
};
