/**
 * @NApiVersion 2.x
 * @NScriptType Suitelet
 */
define(["N/record"], function (record) {
  // Runs on SuiteScript 2.0, where this read worked (unrunnable-entry-scripts, fifth round).
  var TYPES = { so: record.Type.SALES_ORDER };
  function onRequest(context) {
    context.response.write(JSON.stringify(TYPES));
  }
  return { onRequest: onRequest };
});
