/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["./own"], (own) => {
  // Not reported: the project's own objects.
  const onRequest = () => {
    own.clientScriptFileId = 1;
    own.clientScriptModulePath = "./a";
    const page = {};
    page.clientScriptFileId = 1;
    page.clientScriptModulePath = "./a";
  };
  return { onRequest };
});
