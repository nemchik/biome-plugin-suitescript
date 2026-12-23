// A type assertion around NetSuite's define, or around the global object, changes nothing:
// noInvalidDefine reports each call (#345).
function member() {
	const define = (globalThis as any).define as (value: number) => void;
	define(1);
}
function destructured() {
	const { define } = globalThis as any;
	define(2);
}
export { destructured, member };
