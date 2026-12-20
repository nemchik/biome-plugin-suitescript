// NetSuite lists bankstatementparserplugin among its values, but refuses it as an
// unsupported 2.1 script type at upload and at SDF deploy
// (docs/verification/results/nscripttype-value-case.md).
/**
 * @NApiVersion 2.1
 * @NScriptType BankStatementParserPlugin
 */
define([], () => ({
  parseData() {},
}));
