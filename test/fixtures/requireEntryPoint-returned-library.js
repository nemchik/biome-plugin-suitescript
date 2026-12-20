// requireEntryPoint: the script returns a library it loads, whose entry points the rule
// cannot see, so it does not report the file.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["./suitelet-handlers"], (handlers) => {
	return handlers;
});
