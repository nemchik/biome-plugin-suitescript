/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// A Suitelet whose named factory returns no Suitelet entry point. NetSuite refuses the
// script record (docs/verification/results/named-factory-entry-scripts.md); noInvalidEntryPoints
// reports it and requireEntryPoint, in `minimal`, does not (#286).
define([], factory);

function factory() {
	const handleRequest = (context) => context.response.write("ok");
	return { handleRequest };
}
