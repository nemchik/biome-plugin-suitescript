// Ways a file declares a define of its own, each with a call noInvalidDefine would
// report if it were NetSuite's (#345).
import runtime from "N/runtime";

function parameter(define: (value: number) => void) {
	if (runtime.envType) {
		define(1);
	}
}
const arrow = (define) => define(2);
const bare = define => define(3);
const rest = (...define) => define(4);
const destructured = ({ define }) => define(5);
const renamed = ({ shim: [define] = [] }) => define(6);
class Loader {
	constructor(private define) {
		define(7);
	}
	load(define) {
		define(8);
	}
}
const named = function define(value) {
	return value ? define(9) : undefined;
};
function hoisted() {
	define(10);
	function define(value) {
		return value;
	}
}
function variable() {
	var define;
	define(11);
}
function fromModule() {
	const { define } = require("./shim");
	define(12);
}
try {
	runtime.getCurrentScript();
} catch (define) {
	define(13);
}
function hoistedFromBlock() {
	if (runtime.envType) {
		var define = require("./shim");
	}
	define(15);
}
switch (runtime.envType) {
	case "SANDBOX":
		const define = parameter;
		break;
	default:
		define(16);
}
for (const define of [parameter]) {
	define(14);
}
// What only says "define" gives no NetSuite define.
function checked() {
	const define = (value) => {
		// define needs a value
		if (!value) throw new Error("define needs a value");
	};
	define(17);
}
const selfNamed = function () {
	const define = function define(value) {
		return value;
	};
	define(18);
};
function fromMethod() {
	const define = { run(define) { return define; } }.run(parameter);
	define(19);
}
((define) => define(20))(require("./define"));
(function (define, amd) {
	define(21, amd);
})(require("./define"), globalThis.define);
export { arrow, bare, checked, destructured, fromMethod, fromModule, hoisted, hoistedFromBlock, Loader, named, parameter, renamed, rest, selfNamed, variable };
