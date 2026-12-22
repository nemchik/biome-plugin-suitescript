// Members taken by an assignment, not a declaration, beside one of the browser's.
define([], () => {
	let createHash;
	let subtle;
	({ subtle, createHash } = crypto);
	return { createHash, subtle };
});
