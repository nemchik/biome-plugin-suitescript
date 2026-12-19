// requireValidApiVersion: a library with an empty @NApiVersion. NetSuite refuses to save it
// (docs/verification/results/library-load-tags-and-modules.md).
/**
 * @NApiVersion
 */
define([], () => ({ name: "library" }));
