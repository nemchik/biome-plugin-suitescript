// A 2.0 script with a define and an ES import (#289): NetSuite cannot read the file as it is
// written, so a build must turn it into one it can, and the build decides the syntax. Neither
// noSuiteScript20SyntaxError nor noModernSyntaxInSuiteScript20 reports it.
/**
 * @NApiVersion 2.0
 * @NScriptType Suitelet
 */
import { total } from './lines';

define(['N/runtime'], (runtime) => ({
	onRequest: (context) => context.response.write(`${total(runtime.envType)}`),
}));
