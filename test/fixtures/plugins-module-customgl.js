// A Custom GL Lines plug-in may list N/plugins/glPlugin: whether NetSuite has it
// there is unverified (docs/verification/results/n-plugins-modules.md).
/**
 * @NApiVersion 2.1
 * @NScriptType customglplugin
 */
define(["N/log", "N/plugins/glPlugin"], (log, plugin) => ({
  customizeGlImpact() {
    log.audit("plugin", typeof plugin);
  },
}));
