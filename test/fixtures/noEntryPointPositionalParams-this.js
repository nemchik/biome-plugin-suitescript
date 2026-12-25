/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
// The script calls its own entry points through `this` (#385).
define(["N/log"], (log) => {
	class Client {
		// Not the returned object's `this`, whatever it is given to.
		delete(id, options) {
			log.debug(this, options);
			return this.delete(id, options);
		}
	}
	return {
		// Reported: `this` gives it one argument.
		delete(params, options) {
			return new Client().delete(params.id, options);
		},
		// Not reported: `post` gives it a second one.
		get(params, options) {
			return options;
		},
		post(body) {
			const self = this;
			return [this.get(body, { a: 1 }), this.delete(body), () => self.put(body, 1)];
		},
		// Not reported: called through a variable that holds `this`.
		put(body, options) {
			return options;
		},
	};
});
