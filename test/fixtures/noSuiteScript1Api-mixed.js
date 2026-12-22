/**
 * @NApiVersion 2.x
 * @NScriptType UserEventScript
 */
// A tagged 2.x script that still calls 1.0: its bare names are Biome's to report, and the
// methods of what they return are reported here.
define(["N/record"], (record) => {
	const afterSubmit = (context) => {
		const old = nlapiLoadRecord("salesorder", context.newRecord.id);
		const count = old.getLineItemCount("item");
		try {
			record.load({ id: old.getFieldValue("entity"), type: "customer" });
		} catch (e) {
			nlapiLogExecution("ERROR", e.getCode(), count);
			if (e instanceof nlobjError) throw e;
		}
	};
	return { afterSubmit };
});
