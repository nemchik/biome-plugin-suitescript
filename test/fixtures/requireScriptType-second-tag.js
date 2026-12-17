/**
 * Writes the @NScriptType value of the record to the response.
 *
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([], () => ({
  onRequest(context) {
    context.response.write({ output: "ok" });
  },
}));
