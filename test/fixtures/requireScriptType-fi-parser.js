// Oracle documents the Financial Institution Parser plug-in with this value, and
// NetSuite's tag value list names it, so it is valid (ADR 0016, amendment 2026-12-20;
// docs/verification/results/nscripttype-value-case.md).
/**
 * @NApiVersion 2.1
 * @NScriptType FiParserPlugin
 */
define([], () => ({
  getConfigurationPageUrl() {},
  parseData() {},
  getStandardTransactionCodes() {},
  getExpenseCodes() {},
}));
