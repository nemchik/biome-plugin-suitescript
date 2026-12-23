/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Calls and members written over several lines: each message names them on one line.
define(["N/file", "N/llm", "N/record", "N/runtime", "N/search"], (
  file,
  llm,
  record,
  runtime,
  search,
) => {
  record
    // at module scope
    .load({ id: 1, type: "customer" });
  search
    .lookupFields
    .promise({ columns: ["email"], id: 1, type: "customer" });
  const script = runtime
    .getCurrentScript();
  const onRequest = (context) => {
    file
      .load // no promise version
      .promise({ id: "a.txt" });
    llm
      .getRemainingFreeUsage();
    llm
      .generateText({ ociConfig: {}, prompt: script.id });
    record
      .load({ id: 1 });
    record?.
      load({ id: 1 });
    context
      .form // the form
      .clientScriptFileId = 1;
    context
      .form // the form
      .clientScriptModulePath = "./client.js";
    getForm(
      "main",
    ).page.clientScriptFileId = 1;
    getForm(
      "main",
    ).page.clientScriptModulePath = "./client.js";
  };
  return { onRequest };
});
