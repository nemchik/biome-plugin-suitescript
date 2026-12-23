// A library tagged 2.x with nothing newer than ECMAScript 5.1, but for a `const`, which
// Rhino accepts (C-026): no report on the tag.
define([], function () {
	/** @NApiVersion 2.x */
	const LIMIT = 10;
	return { limit: function () { return LIMIT; } };
});
