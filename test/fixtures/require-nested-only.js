// No `define` and no top-level `require`: the only `require` is inside a function, so it
// is not a `require` in place of `define`. requireDefineInScript and
// noRequireInsteadOfDefine look only at top-level calls.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
function load() {
	require(["N/log"], (log) => log.debug("loaded"));
}
