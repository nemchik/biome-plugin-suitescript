/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/ui/serverWidget"], (serverWidget) => {
  // Not reported: no run of the code sets both.
  const inBranches = (form, a) => {
    if (a) {
      form.clientScriptFileId = 1;
    } else {
      form.clientScriptModulePath = "./client.js";
    }
  };
  const inExpression = (form, a) => {
    a ? (form.clientScriptModulePath = "./a.js") : (form.clientScriptFileId = 2);
  };
  const inElseIf = (form, a) => {
    if (a === 1) form.clientScriptModulePath = "./a.js";
    else if (a === 2) form.clientScriptFileId = 1;
    else form.clientScriptModulePath = "./b.js";
  };
  const withReturn = (form, a) => {
    if (a) {
      form.clientScriptFileId = 1;
      return form;
    }
    form.clientScriptModulePath = "./client.js";
    return form;
  };
  const withThrow = (form, a) => {
    if (a > 1) {
      form.clientScriptModulePath = "./client.js";
      if (a > 2) throw new Error("a");
      else return;
    }
    form.clientScriptFileId = 1;
  };
  const inCases = (form, a) => {
    switch (a) {
      case 1:
        form.clientScriptFileId = 1;
        break;
      case 2: {
        form.clientScriptModulePath = "./client.js";
        break;
      }
      default:
        form.clientScriptFileId = 2;
    }
  };
  // Not reported: two forms with the same name.
  const nested = (form) => {
    form.clientScriptModulePath = "./client.js";
    return () => {
      const form = serverWidget.createForm({ title: "B" });
      form.clientScriptFileId = 1;
      return form;
    };
  };
  const inBlocks = (list) => {
    {
      const form = serverWidget.createForm({ title: "A" });
      form.clientScriptFileId = 1;
      list.push(form);
    }
    {
      const form = serverWidget.createForm({ title: "B" });
      form.clientScriptModulePath = "./client.js";
      list.push(form);
    }
  };
  const onRequest = (context) => {
    const form = serverWidget.createForm({ title: "A" });
    context.response.writePage({ pageObject: form });
  };
  return { inBlocks, inBranches, inCases, inElseIf, inExpression, nested, onRequest, withReturn, withThrow };
});
