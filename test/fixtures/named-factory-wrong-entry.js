/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// A Suitelet whose named factory returns no Suitelet entry point. That NetSuite refuses the
// script record is verified only for an inline factory, so noInvalidEntryPoints reports it
// and requireEntryPoint, in `minimal`, does not (#286).
define([], factory);

function factory() {
	const handleRequest = (context) => context.response.write("ok");
	return { handleRequest };
}
