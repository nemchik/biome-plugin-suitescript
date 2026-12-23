// A 2.x JavaScript ES module library with only an export (#289): a build source, so
// noModernSyntaxInSuiteScript20 does not report the arrow function or the export.
// noOldApiVersion-library.js is the same shape in a define.
/**
 * @NApiVersion 2.x
 */
export const total = (lines) => lines.length;
