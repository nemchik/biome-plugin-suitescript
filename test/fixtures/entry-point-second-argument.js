/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
// The script itself can give these functions a second argument, so none is reported.
define(["exports", "N/log"], (exports, log) => {
	const callback = (row, index) => index;
	exports.pageInit = callback;
	[1, 2].map(callback);
	const spread = (a, b) => b;
	exports.postSourcing = spread;
	spread(...[1, 2]);
	const viaCall = (a, b) => b;
	exports.sublistChanged = viaCall;
	viaCall.call(null, 1, 2);
	const copied = (a, b) => b;
	const copy = copied;
	exports.lineInit = copied;
	copy(1, 2);
	const onExports = (a, b) => b;
	exports.fieldChanged = onExports;
	exports.fieldChanged(1, 2);
	exports.validateLine = (a, b) => b;
	exports["validateLine"](1, 2);
	const recursive = function self(a, b) {
		return b ? 1 : self(a, 1);
	};
	exports.validateField = recursive;
	const saveRecord = (a, b) => b;
	exports.saveRecord = saveRecord;
	[1, 2].some(saveRecord);
	// Not reported: a parameter with a default is not undefined.
	exports.validateInsert = (context, logger = log) => logger;
	// Reported: the third parameter, which has no default.
	exports.validateDelete = (context, logger = log, extra) => extra;
	// Reported: every read calls it with one argument or names it.
	const once = (context, extra) => extra;
	exports.localizationContextEnter = once;
	exports.localizationContextExit = once;
	once({});
	exports.localizationContextExit({});
});
