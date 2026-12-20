/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Entry point set on `module.exports`, nothing returned: NetSuite creates the record
// and runs it (unrunnable-entry-scripts, sixth round).
define(["module"], (module) => {
  const onRequest = (context) => {
    context.response.write("ok");
  };
  module.exports = { onRequest };
});
