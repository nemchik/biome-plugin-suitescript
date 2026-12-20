// A TypeScript library (no tags) with a lazy `require` inside a function: the compiler
// wraps the module in a `define`, so this is a load inside `define`, not a `require` in
// place of one. noRequireInsteadOfDefine does not report it.
import log from "N/log";

export function loadRecordType() {
	require(["N/record"], (record) => {
		log.debug({ title: "type", details: record.Type.SALES_ORDER });
	});
}
