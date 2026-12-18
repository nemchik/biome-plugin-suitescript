// NetSuite rejects this Oracle-listed value for 2.1 at upload and at SDF deploy
// (docs/verification/results/nscripttype-value-case.md).
/**
 * @NApiVersion 2.1
 * @NScriptType EmailCapturePlugin
 */
define([], () => ({
  process() {},
}));
