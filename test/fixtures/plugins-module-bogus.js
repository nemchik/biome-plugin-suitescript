// An unknown N/plugins module is reported in a plug-in too.
/**
 * @NApiVersion 2.1
 * @NScriptType CustomGLPlugin
 */
define(["N/log", "N/plugins/bogus"], (log, plugin) => ({
  customizeGlImpact() {
    log.audit("plugin", typeof plugin);
  },
}));
