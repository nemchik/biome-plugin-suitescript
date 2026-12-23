// Members taken by a parameter's default value, and a method taken from the log global.
define([], () => {
	function hash(input, { createHash } = crypto) {
		return createHash({ input });
	}
	const { debug } = log;
	return { debug, hash };
});
