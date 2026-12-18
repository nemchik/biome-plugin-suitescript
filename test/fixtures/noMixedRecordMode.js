/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/record"], (record) => {
	const onRequest = (context) => {
		// Standard mode (no isDynamic): dynamic-only line calls are reported.
		const standard = record.create({ type: record.Type.JOURNAL_ENTRY });
		standard.selectNewLine({ sublistId: "line" });
		standard.setCurrentSublistValue({ sublistId: "line", fieldId: "memo", value: "a" });
		standard.commitLine({ sublistId: "line" });
		// Not reported: the standard-mode calls.
		standard.setSublistValue({ sublistId: "line", fieldId: "memo", line: 0, value: "a" });
		standard.getSublistValue({ sublistId: "line", fieldId: "memo", line: 0 });

		// Dynamic mode: setSublistValue is reported.
		const dynamic = record.load({ type: "journalentry", id: context.request.parameters.id, isDynamic: true });
		dynamic.setSublistValue({ sublistId: "line", fieldId: "memo", line: 0, value: "a" });
		// Not reported: the dynamic-mode calls, and getSublistValue, which works in both.
		dynamic.selectLine({ sublistId: "line", line: 0 });
		dynamic.getSublistValue({ sublistId: "line", fieldId: "memo", line: 0 });
		dynamic.commitLine({ sublistId: "line" });

		// Explicit isDynamic: false is standard mode; a chained call is checked too.
		record.copy({ type: "journalentry", id: 1, isDynamic: false }).cancelLine({ sublistId: "line" });

		// Not reported: a mode that is not a literal, and a reassigned variable.
		const unknown = record.create({ type: "journalentry", isDynamic: context.request.parameters.dyn === "T" });
		unknown.selectNewLine({ sublistId: "line" });
		let later = record.create({ type: "journalentry" });
		later = record.create({ type: "journalentry", isDynamic: true });
		later.selectNewLine({ sublistId: "line" });
	};

	return { onRequest };
});
