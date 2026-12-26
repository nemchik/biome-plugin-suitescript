// Matrix: an untagged file whose factory, given by name, hides some of the names it returns. They
// may add another type's entry points, so no type is inferred, as with an inline factory.
define(["N/currentRecord"], factory);

function factory(currentRecord) {
	return { ...base, onRequest: () => currentRecord };
}
