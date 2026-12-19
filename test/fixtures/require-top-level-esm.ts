/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// A TypeScript source with a top-level `require`: the compiler moves it into the
// `define` callback it writes, so it is a load inside `define`, not a `require` in place
// of one. Neither requireDefineInScript nor noRequireInsteadOfDefine reports it.
import log from "N/log";

require(["N/record"], (record) => {
	log.debug({ title: "type", details: record.Type.SALES_ORDER });
});

export const onRequest = (context) => context.response.write("ok");
