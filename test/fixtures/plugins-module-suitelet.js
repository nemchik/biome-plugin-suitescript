// NetSuite has no N/plugins/glPlugin in a Suitelet: it refuses the script record
// (docs/verification/results/n-plugins-modules.md).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/plugins/glPlugin"], (plugin) => ({
  onRequest(context) {
    context.response.write(typeof plugin);
  },
}));
