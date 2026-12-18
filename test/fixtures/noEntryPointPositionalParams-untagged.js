// Not reported: an untagged file, whose script type would be a guess.
define([], () => ({
	onRequest(request, response) {
		response.write("x");
	},
}));
