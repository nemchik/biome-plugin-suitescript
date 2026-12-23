/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define([], () => {
	const onLoad = (context) => {
		// Reported: the event type, however it is read.
		const { type } = context;
		if (type === "create") return;
		const { "type": quoted } = context;
		if (quoted === "edit") return;
		if (context["type"] === "view") return;
		const copy = context.type;
		switch (copy) {
			case "copy":
				break;
		}
		// Not reported: the type of something else, and a variable that is assigned again.
		const { newRecord, newRecord: { type: recordType } } = context;
		if (recordType === "customer") return;
		let changed = context.type;
		changed = "x";
		if (changed === "delete") return;
		// Not reported: another declaration gives it a value too.
		if (newRecord) {
			var kind = "customer";
		} else {
			var kind = context.type;
		}
		if (kind === "customer") return;
	};
	// Not reported: the function's own name is not its parameter.
	const onSave = function own() {
		return own.type === "create";
	};
	return { beforeLoad: onLoad, beforeSubmit: onSave };
});
