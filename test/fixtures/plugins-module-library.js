// A library that lists N/plugins/glPlugin throws MODULE_DOES_NOT_EXIST as it loads
// (docs/verification/results/n-plugins-modules.md).
/**
 * @NApiVersion 2.1
 */
define(["N/plugins/glPlugin"], (plugin) => ({
  kind: typeof plugin,
}));
