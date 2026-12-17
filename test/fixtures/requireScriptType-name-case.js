// NetSuite reads a lower-case tag name as @NScriptType
// (docs/verification/results/sdf-validate-tags.md).
/**
 * @NApiVersion 2.1
 * @nscripttype Suitelet
 */
define([], () => ({
  onRequest: ({ response }) => response.write("ok"),
}));
