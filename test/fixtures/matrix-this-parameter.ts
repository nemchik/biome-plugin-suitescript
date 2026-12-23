// Matrix: a tagged Suitelet in which every function has a TypeScript `this` parameter: the
// define callback, the entry point, a nested function and a require callback. `this` takes
// no argument, so each rule reads the parameter after it as the first.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/file", "N/log", "N/record"], function (this: any, file: any, log: any, rec: any) {
	function onRequest(this: any, context: any, response: any) {
		file.load({ id: context.request.parameters.file });
		log.debug("only a title");
		log.debug({ title: "request", details: context.request.headers });
		[1, 2].forEach(function (this: any, id: number) {
			rec.load({ id });
		});
		require(["N/search"], function (this: any, s: any) {
			for (const id of ["a"]) s.load({ id });
		});
		response.write("done");
	}
	return { onRequest };
});
