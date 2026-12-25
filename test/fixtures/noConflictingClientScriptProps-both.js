/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/ui/serverWidget"], (serverWidget) => {
  // Reported: one run of the code can set both.
  const oneInBranch = (form, a) => {
    if (a) {
      form.clientScriptFileId = 1;
    }
    form.clientScriptModulePath = "./client.js";
  };
  const returnBetween = (form, a) => {
    form.clientScriptModulePath = "./client.js";
    if (a) return;
    form.clientScriptFileId = 1;
  };
  const returnInCallback = (form, ids) => {
    if (ids) {
      ids.forEach((id) => {
        form.clientScriptFileId = id;
        return;
      });
    }
    form.clientScriptModulePath = "./client.js";
  };
  const fallsThrough = (form, a) => {
    switch (a) {
      case 1:
        form.clientScriptFileId = 1;
      case 2:
        form.clientScriptModulePath = "./client.js";
    }
  };
  const breakOfALoop = (form, ids) => {
    for (const id of ids) {
      form.clientScriptFileId = id;
      break;
    }
    form.clientScriptModulePath = "./client.js";
  };
  const inTry = (form) => {
    try {
      form.clientScriptFileId = 1;
      return;
    } finally {
      form.clientScriptModulePath = "./client.js";
    }
  };
  const caught = (form, a) => {
    try {
      form.clientScriptFileId = 1;
      throw new Error(a);
    } catch (e) {
      a.push(e);
    }
    form.clientScriptModulePath = "./client.js";
  };
  const hoisted = (form) => {
    addClient();
    form.clientScriptModulePath = "./client.js";
    return form;
    function addClient() {
      form.clientScriptFileId = 1;
    }
  };
  const onRequest = (context) => {
    const page = { form: serverWidget.createForm({ title: "A" }) };
    page.form.clientScriptFileId = 1;
    page.form.clientScriptModulePath = "./client.js";
    context.response.writePage({ pageObject: page.form });
  };
  return { breakOfALoop, caught, fallsThrough, hoisted, inTry, onRequest, oneInBranch, returnBetween, returnInCallback };
});
