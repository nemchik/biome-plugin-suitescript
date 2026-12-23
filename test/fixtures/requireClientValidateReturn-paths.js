/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
// Every validator here can end without a value, so each is reported once. Each block
// declares its own, because the rule goes by the name a function is bound to.
define(["N/log"], (log) => {
	const isValid = (context) => context.fieldId !== "memo";
	// Ends after an if with no else.
	{
		function validateField(context) {
			if (isValid(context)) {
				return true;
			}
		}
	}
	// One branch of the else does not return.
	{
		const validateField = (context) => {
			if (isValid(context)) return true;
			else if (context.line) return false;
			else log.debug("field", context.fieldId);
		};
	}
	// A return with no value, and one before a value.
	{
		const validateField = (context) => {
			if (!context.sublistId) return;
			return isValid(context);
		};
	}
	// A return with no value whose finally ends, so it still counts; reported once
	// though the end can be reached too.
	{
		const validateField = function (context) {
			try {
				if (!context.sublistId) return;
				isValid(context);
			} finally {
				log.debug("field", context.fieldId);
			}
		};
	}
	// The catch logs and goes on.
	{
		const validateField = (context) => {
			try {
				return isValid(context);
			} catch (e) {
				log.error("field", e);
			}
		};
	}
	// A switch with no default, however many cases return.
	{
		const validateField = (context) => {
			switch (context.fieldId) {
				case "memo":
					return isValid(context);
				case "entity":
					return true;
			}
		};
	}
	// A default that breaks, and a last case that ends.
	{
		const validateField = (context) => {
			switch (context.fieldId) {
				case "memo":
					return isValid(context);
				default:
					break;
			}
		};
	}
	{
		const validateField = (context) => {
			switch (context.fieldId) {
				default:
					return isValid(context);
				case "entity":
					log.debug("field", context.fieldId);
			}
		};
	}
	// A loop that may not run, or runs out.
	{
		const validateField = (context) => {
			for (const line of context.lines) {
				if (!isValid(line)) return false;
			}
		};
	}
	{
		const validateField = (context) => {
			while (context.line) return isValid(context);
		};
	}
	{
		const validateField = (context) => {
			do {
				if (!isValid(context)) continue;
				return true;
			} while (context.line);
		};
	}
	// Breaks out of an endless loop.
	{
		const validateField = (context) => {
			while (true) {
				if (isValid(context)) break;
			}
		};
	}
	// A labelled break, out of a block and out of an endless loop inside another.
	{
		const validateField = (context) => {
			check: {
				if (isValid(context)) break check;
				return false;
			}
		};
	}
	{
		const validateField = (context) => {
			lines: for (;;) {
				for (;;) {
					if (isValid(context)) break lines;
				}
			}
		};
	}
	// Only the nested functions return.
	{
		const validateField = (context) => {
			const failed = context.lines.filter((line) => {
				return !isValid(line);
			});
			log.debug("failed", failed);
		};
	}
	// The helper may return, so its call does not end the function.
	{
		const validateField = (context) => {
			const fail = (message) => {
				if (message) throw new Error(message);
			};
			if (isValid(context)) return true;
			fail(context.fieldId);
		};
	}
	return { validateField };
});
