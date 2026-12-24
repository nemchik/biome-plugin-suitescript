/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 */
// `export *` hides which names the module exports.
import * as search from "N/search";
export * from "./base";
const toLine = (line, index) => ({ index, line }); // not reported: `map` is a local variable
export function getInputData() {
	const map = toLine;
	return [1].map(map);
}
const total = (context, extra) => extra; // reported
export { total as summarize };
