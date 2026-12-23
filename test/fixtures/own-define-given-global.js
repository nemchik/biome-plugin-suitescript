// Each define holds NetSuite's, so noInvalidDefine reports each call (#345).
(function (define) {
	define(1);
})(typeof define === "function" && define.amd ? define : () => {});
((define) => define(2))(window.define);
function fromGlobal() {
	const define = globalThis.define;
	define(3);
}
fromGlobal();
(function (define) {
	define(4);
}).call(this, typeof define === "function" ? define : null);
(function (root, define) {
	define(5, root);
}).apply(this, [this, window["define"]]);
((define) => define(6))(this.define);
(({ define }) => define(7))(globalThis);
function destructured() {
	const { define } = globalThis;
	define(8);
}
destructured();
