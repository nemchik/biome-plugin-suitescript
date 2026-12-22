/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Generic names that are something else here: locals, parameters, keys, members, labels.
define(['N/record', 'exports', 'module'], (record, exports, module) => {
	const { name, event: renamed } = record;
	let status;
	class Node {
		static screen = 1;
		history() {
			return this.parent;
		}
	}
	function describe(event, { top }, [origin], ...frames) {
		return [event, top, origin, frames, open(), close, Node.screen];
	}
	function open() {}
	var close = 1;
	const row = { name, event: 1, top: 2, self: { parent: 3 }, stop() {}, focus: () => 1 };
	stop: for (const location of [row.name, row.top, row['event']]) {
		if (location) break stop;
	}
	try {
		status = row.self.parent;
	} catch (performance) {
		status = performance.name;
	}
	// Assigned without a declaration: outside strict code this makes the global.
	history = [renamed];
	const onRequest = () => [history, status, describe, exports, module];
	return { onRequest };
});
