/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 */
define(["N/file", "N/record", "N/render", "N/runtime", "N/search"], (
  file,
  record,
  render,
  runtime,
  search,
) => {
  const execute = () => {
    // Reported: a numeric internal id, as a number or a numeric string (7 in all).
    search.load({ id: 1001 });
    search.load({ id: "1002" });
    record.load({ id: 1003, type: "customrecord_example" });
    file.load({ id: 1004 });
    file.load(1005);
    render.mergeEmail({ entity: null, templateId: 1006 });
    const renderer = render.create();
    renderer.setTemplateById({ id: 1007 });

    // Not reported: script ids, paths, parameters and values from elsewhere.
    const script = runtime.getCurrentScript();
    search.load({ id: "customsearch_example" });
    search.load({ id: script.getParameter({ name: "custscript_search" }) });
    record.load({ id: script.getParameter({ name: "custscript_rec" }), type: "customer" });
    file.load({ id: "SuiteScripts/example/template.html" });
    file.load("SuiteScripts/example/template.html");
    renderer.setTemplateByScriptId({ scriptId: "CUSTTMPL_EXAMPLE" });
    // Not reported: a negative id is a system record, the same in every account.
    record.load({ id: -5, type: "employee" });
    // Not reported: not an N/ module.
    const store = { load: (options) => options };
    store.load({ id: 1008 });
  };

  return { execute };
});
