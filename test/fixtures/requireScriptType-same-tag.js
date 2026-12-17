/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 * @NScriptType suitelet
 */
define([], () => ({
  onRequest(context) {
    context.response.write({ output: "ok" });
  },
}));
