// Matrix: a tagged scheduled script as an ES module that imports each module's default
// beside a named import.
/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 */
import log, { debug } from "N/log";
import record, { Type } from "N/record";
import s, { lookupFields } from "N/search";

record.load({ id: 1, type: Type.CUSTOMER });

export function execute() {
	log.debug("only a title");
	debug({ title: "loaded", details: "a" });
	record.load({ id: 1 });
	record.bogus();
	for (const id of ["1", "2"]) {
		s.lookupFields({ id, type: s.Type.CUSTOMER, columns: ["email"] });
		lookupFields({ id, type: s.Type.BOGUS, columns: ["email"] });
	}
}
