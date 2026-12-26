// A factory given by name is followed when its name can hold nothing else.
define(["N/record", "N/search"], factory);

function factory(rec, search) { // reported: rec
	return { rec, search };
}
