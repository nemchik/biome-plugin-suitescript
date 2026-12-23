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
