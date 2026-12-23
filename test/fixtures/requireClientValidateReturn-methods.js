// An untagged client script, by its entry points, that returns methods and quoted keys.
define(["N/log"], (log) => ({
	// Reported.
	validateField(context) {
		if (context.fieldId) return true;
	},
	// Reported.
	"validateLine": function (context) {
		if (!context.sublistId) return;
		return true;
	},
	validateDelete: (context) => {
		if (context.sublistId) return true;
		throw new Error("no sublist");
	},
	saveRecord() {
		log.debug("save", "ok");
		return true;
	},
}));
