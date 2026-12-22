/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// The wrappers that bundlers put around vendored libraries, pasted in a script. Only
// webpack's last line is reported: it reads `self` before any check.
// Rollup:
(function (global, factory) {
	typeof exports === 'object' && typeof module !== 'undefined' ? factory(exports) :
	typeof define === 'function' && define.amd ? define(['exports'], factory) :
	(global = typeof globalThis !== 'undefined' ? globalThis : global || self, factory(global.A = {}));
})(this, function (exports) { exports.a = 1; });
// Rollup before 2.50, and a default export:
(function (global, factory) {
	typeof exports === 'object' && typeof module !== 'undefined' ? module.exports = factory() :
	typeof define === 'function' && define.amd ? define(factory) :
	(global = global || self, global.B = factory());
}(this, function () { return 1; }));
// Rollup, minified:
!function (e, t) { "object" == typeof exports && "undefined" != typeof module ? t(exports) : "function" == typeof define && define.amd ? define(["exports"], t) : t((e = "undefined" != typeof globalThis ? globalThis : e || self).C = {}); }(this, function (e) { e.c = 1; });
// umdjs:
(function (root, factory) {
	if (typeof define === 'function' && define.amd) {
		define(['exports'], factory);
	} else if (typeof exports === 'object' && typeof exports.nodeName !== 'string') {
		factory(exports);
	} else if (typeof module === 'object' && module.exports) {
		module.exports = factory();
	} else {
		root.D = factory({});
	}
}(typeof self !== 'undefined' ? self : this, function () { return 1; }));
// Browserify:
(function (f) {
	if (typeof exports === "object" && typeof module !== "undefined") { module.exports = f(); }
	else if (typeof define === "function" && define.amd) { define([], f); }
	else {
		var g;
		if (typeof window !== "undefined") { g = window; }
		else if (typeof global !== "undefined") { g = global; }
		else if (typeof self !== "undefined") { g = self; }
		else { g = this; }
		g.E = f();
	}
})(function () { return 1; });
// webpack:
(function (root, factory) {
	if (typeof exports === 'object' && typeof module === 'object')
		module.exports = factory();
	else if (typeof define === 'function' && define.amd)
		define([], factory);
	else if (typeof exports === 'object')
		exports["F"] = factory();
	else
		root["F"] = factory();
})(self, function () { return 1; });
