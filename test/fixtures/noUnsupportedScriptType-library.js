// noUnsupportedScriptType: a library with a script type NetSuite does not accept. NetSuite
// refuses to save it, and refuses the record of an entry script that depends on it
// (docs/verification/results/library-load-tags-and-modules.md, unrunnable-entry-scripts.md).
/**
 * @NApiVersion 2.1
 * @NScriptType Bogus
 */
define([], () => ({ name: "library" }));
