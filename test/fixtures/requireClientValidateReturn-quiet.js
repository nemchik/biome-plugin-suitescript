/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
// No validator here can end without a value, or the rule cannot tell, so none is
// reported. Each block declares its own, because the rule goes by the name a function
// is bound to.
define(["N/log", "./checks"], (log, checks) => {
	const isValid = (context) => context.fieldId !== "memo";
	// Both branches return.
	{
		const validateField = (context) => {
			if (isValid(context)) return true;
			else {
				return false;
			}
		};
	}
	// Ends in a throw, or only throws.
	{
		const validateField = (context) => {
			if (isValid(context)) return true;
			throw new Error("invalid");
		};
	}
	{
		const validateField = () => {
			throw new Error("not written yet");
		};
	}
	// Try, catch and finally.
	{
		const validateField = (context) => {
			try {
				return isValid(context);
			} catch (e) {
				log.error("field", e);
				return false;
			} finally {
				log.debug("field", context.fieldId);
			}
		};
	}
	{
		const validateField = (context) => {
			try {
				if (!context.sublistId) return;
				log.debug("field", context.fieldId);
			} finally {
				// Replaces every other ending, the return with no value included.
				return true;
			}
		};
	}
	// A switch whose default returns, with a case that falls through.
	{
		const validateField = (context) => {
			switch (context.fieldId) {
				case "memo":
					log.debug("field", context.fieldId);
				case "entity":
					return isValid(context);
				default:
					return true;
			}
		};
	}
	{
		const validateField = (context) => {
			switch (context.fieldId) {
				default:
					log.debug("field", context.fieldId);
				case "entity":
					return isValid(context);
			}
		};
	}
	// Endless loops: the end is out of reach, and a break inside is another's.
	{
		const validateField = (context) => {
			for (;;) {
				if (isValid(context)) return true;
			}
		};
	}
	{
		const validateField = (context) => {
			while (true) {
				switch (context.fieldId) {
					case "memo":
						break;
					default:
						return true;
				}
				for (const line of context.lines) if (line) break;
			}
		};
	}
	{
		const validateField = (context) => {
			do {
				if (!isValid(context)) return false;
			} while (1);
		};
	}
	{
		const validateField = (context) => {
			do {
				return isValid(context);
			} while (context.line);
		};
	}
	// A label that nothing breaks to, and a labelled continue.
	{
		const validateField = (context) => {
			lines: while (true) {
				for (const line of context.lines) {
					if (line) continue lines;
				}
				return true;
			}
		};
	}
	// Code after a return is out of reach, and a nested function's return is its own.
	{
		const validateField = (context) => {
			context.lines.forEach((line) => {
				if (!line) return;
				log.debug("line", line);
			});
			return true;
			return;
		};
	}
	// Ends in a call to a function in this file that always throws, or never ends.
	{
		function validateField(context) {
			if (isValid(context)) return true;
			fail(context.fieldId);
		}
		function fail(message) {
			log.error("field", message);
			raise(message);
		}
		const raise = (message) => {
			throw new Error(message);
		};
	}
	// An expression body: what a call returns is not known.
	{
		const validateField = (context) => log.debug("field", context.fieldId);
	}
	// A returned call and a returned undefined are values.
	{
		const validateField = (context) => {
			if (isValid(context)) return checks.field(context);
			return undefined;
		};
	}
	// A generator returns an object at once, whatever its body does.
	{
		const validateField = function* (context) {
			yield isValid(context);
		};
	}
	// Methods of a class, and a function passed through a wrapper.
	{
		class Validator {
			validateField(context) {
				log.debug("field", context.fieldId);
			}
		}
		const validateField = checks.wrap((context) => {
			log.debug("field", context.fieldId);
		});
	}
	return { validateField };
});
