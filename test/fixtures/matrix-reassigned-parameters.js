// A `define` parameter that is given another value may not hold the module (#386), wherever
// a function reads it. The calls marked "reported" are on the module.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([
	"N/record",
	"N/search",
	"N/query",
	"N/file",
	"N/config",
	"N/email",
	"N/render",
	"N/task",
	"N/action",
	"N/log",
], (
	record,
	search,
	query,
	file,
	config,
	email,
	render,
	task,
	action,
	log,
) => {
	const local = { load: (options) => options.id, send: () => {} };

	// It keeps the module it has.
	record = record || {};
	search ??= local;
	query = (query || globalThis.query) ?? local;

	// It gets another value.
	file = local;
	config &&= local;
	({ email } = { email: local });
	const setRender = (value) => {
		render = value;
	};
	log = local;

	const onRequest = (context) => {
		record.load({ id: 1 }); // reported
		search.load({}); // reported
		query.load({}); // reported
		file.load({ id: 1 });
		config.load({});
		email.send({});
		render.mergeEmail({ templateId: 1 });
		{
			let action = local;
			action = record;
			action.execute({});
		}
		action.execute({}); // reported

		// This one first runs before the name is assigned.
		task = task.create({}); // reported
		task.create({});
		try {
			task.submit();
		} catch (e) {
			context.response.write(log.error("failed", String(e)));
		}
	};
	return { onRequest, setRender };
});
