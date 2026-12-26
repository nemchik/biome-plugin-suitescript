// Only the first define's factory is followed by its name: NetSuite runs no other.
define(["N/record"], first);
define(["N/search"], second);

function first(rec) { // reported
	return rec;
}
function second(srch) {
	return srch;
}
