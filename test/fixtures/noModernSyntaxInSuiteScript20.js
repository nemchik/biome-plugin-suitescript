/**
 * @NApiVersion 2.x
 * @NScriptType ScheduledScript
 */
define(['N/search'], function (search) {
	const LIMIT = 10;
	var es5 = { get size() { return LIMIT; } };
	function execute(context = {}) {
		let count = 0;
		var arrow = () => count;
		var greeting = `hello`;
		var { type } = context;
		var [first] = [1];
		var copy = [...[1, 2]];
		function rest(...args) { return args; }
		for (var item of [1]) { count += item; }
		var shorthand = { count };
		var method = { run() {} };
		var computed = { [type]: 1 };
		var safe = context?.type;
		var fallback = context.type ?? 'x';
		var power = 2 ** 3;
		class Thing {}
		function* gen() { yield 1; }
		async function later() { await search; }
		return [es5, arrow, greeting, first, copy, rest, shorthand, method, computed, safe, fallback, power, Thing, gen, later];
	}
	return { execute: execute };
});
