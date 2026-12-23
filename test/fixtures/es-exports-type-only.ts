// `export type` exports nothing at run time, so the file is a library and has no missing
// @NScriptType (#352).
import * as runtime from "N/runtime";

function onRequest() {
	return runtime.envType;
}
export type { onRequest };
