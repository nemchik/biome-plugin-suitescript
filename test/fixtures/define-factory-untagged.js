// The factory given by name returns a Suitelet's entry point, which implies the script type.
define(["N/currentRecord"], factory);

function factory(currentRecord) {
	return { onRequest: () => currentRecord };
}
