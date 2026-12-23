// A define declared where the call cannot see it: every call is NetSuite's, and
// noInvalidDefine reports each (#345).
function load(define) {
	return define;
}
const nested = () => {
	const define = load;
	return define;
};
{
	const define = nested;
	load(define);
}
const holder = { define: load };
load(holder.define);
define(1);
const inside = (value = () => { const define = load; return define; }) => define(2);
load(inside);
