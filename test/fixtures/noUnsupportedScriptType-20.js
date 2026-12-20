// noUnsupportedScriptType: only 2.1 files were tested, so a 2.0 file with a value NetSuite
// does not accept is requireScriptType's.
/**
 * @NApiVersion 2.0
 * @NScriptType Bogus
 */
define([], function () {
  return { onRequest: function () {} };
});
