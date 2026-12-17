// Oracle's custom record action template writes the tag name as @NAPIVersion, and
// NetSuite reads it as @NApiVersion (docs/verification/results/sdf-validate-tags.md).
/**
 * @NAPIVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/ui/serverWidget"], (serverWidget) => ({
  onRequest() {},
}));
