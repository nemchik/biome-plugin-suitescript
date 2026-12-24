/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/ui/serverWidget"], (serverWidget) => {
  // Each member sets one of the two, on a form of its own.
  class Pages {
    byPath(form) {
      form.clientScriptModulePath = "./client.js";
    }
    byId(form) {
      form.clientScriptFileId = 12;
    }
    both(form) {
      form.clientScriptFileId = 12;
      form.clientScriptModulePath = "./client.js"; // reported by noConflictingClientScriptProps
    }
  }
  const onRequest = () => new Pages().both(serverWidget.createForm({ title: "A" }));
  return { onRequest };
});
