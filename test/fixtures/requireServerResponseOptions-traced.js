/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Reported, each on its own line: the response NetSuite passes to onRequest, whatever its name.
define([], () => {
	function onRequest(context) {
		context.response.setHeader({ name: "X-A" }); // needs the value
		const { response } = context;
		response.write({}); // needs the output
		const res = context.response;
		res.writeFile({}); // needs the file
		const { response: out } = context;
		out.writeLine({}); // needs the output
	}
	return { onRequest };
});
