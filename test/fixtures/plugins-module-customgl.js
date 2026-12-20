// A running Custom GL Lines plug-in that lists N/plugins/glPlugin fails to load with
// MODULE_DOES_NOT_EXIST (docs/verification/results/n-plugins-modules.md).
/**
 * @NApiVersion 2.1
 * @NScriptType customglplugin
 */
define(["N/log", "N/plugins/glPlugin"], (log, plugin) => ({
  customizeGlImpact() {
    log.audit("plugin", typeof plugin);
  },
}));
