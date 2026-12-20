// NetSuite lists bankconnectivityplugin among its values, but upload refuses it as an
// unsupported 2.1 script type with Server SuiteScript, the one feature Oracle says it
// needs, on (docs/verification/results/nscripttype-value-case.md).
/**
 * @NApiVersion 2.1
 * @NScriptType BankConnectivityPlugin
 */
define([], () => ({
  downloadPreviousDayBankStatementFile() {},
  getRequiredConfigurationFields() {},
}));
