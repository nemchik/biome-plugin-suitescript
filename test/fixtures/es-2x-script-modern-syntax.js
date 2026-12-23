// A 2.x JavaScript ES module script (#289): a build source, whose build decides the syntax
// NetSuite reads (ADR 0017). Neither noSuiteScript20SyntaxError nor
// noModernSyntaxInSuiteScript20 reports it, as in a .ts file. noOldApiVersion reports the tag.
// amd-2x-script-modern-syntax.js is the same code in a define.
/**
 * @NApiVersion 2.x
 * @NScriptType Suitelet
 */
import * as runtime from 'N/runtime';

export const onRequest = (context) => {
	const { id } = runtime.getCurrentUser();
	context.response.write(`user ${id ?? 'none'}`);
	return import('./other');
};
