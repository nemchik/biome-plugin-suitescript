/**
 * @NApiVersion 2.1
 */
// noRefusedModuleScopeCalls: a library that mentions the script type tag only in a string and in
// a line comment (// @NScriptType Suitelet), which NetSuite does not read as a tag
// (docs/verification/results/apiversion-tag-in-library-body.md), so it is still a
// library, and its module-scope record.create is reported.
define(["N/record"], (record) => {
	const HINT = "Scripts that use this library declare @NScriptType Suitelet.";
	const draft = record.create({ type: "customer" });
	return { HINT, draft };
});
