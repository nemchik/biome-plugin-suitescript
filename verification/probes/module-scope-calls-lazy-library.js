/**
 * Does a governed `N/` call in a library's module scope fail when the library
 * is loaded inside an entry point, not while the entry script loads (#257, the
 * minimal preset)? module-scope-record-calls showed `record.create` and
 * `record.load` stopping a RESTlet that lists such a library as a `define`
 * dependency, and module-scope-search-call a catchable throw from `getRange`.
 * Here the call is the uncaught top-level code of a 2.1 library written into
 * the scratch folder and loaded with `require` inside `run()`, in a try/catch,
 * so it runs with the entry point's governance. A `noModuleScopeApiCalls`
 * report on a library is only "unrunnable" if this fails too.
 *
 * One case per run (`--param case=<name>`), so a failure the try/catch cannot
 * capture loses only its own case. The calls use the scratch record type,
 * which a writing probe holds at FULL; the `load` case first saves a scratch
 * record named with the run's prefix (the host deletes it) and loads that id.
 * `@writes` because it saves files with `N/file` and a record; Allow JS / HTML
 * Uploads is needed for a `.js` save (automation.md, lesson 11).
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @permission ADMI_ALLOW_JS_HTML_UPLOAD FULL
 * @param case ^(control|create|load|search)$
 * @timeout 45
 * @rule noModuleScopeApiCalls
 * @rule noApiCallInDefine
 * @contradiction C-011
 */
define(["N/file", "N/record", "require"], (file, record, require) => ({
  run({ case: which }, { scratch }) {
    const result = { case: which };
    const header = "/**\n * @NApiVersion 2.1\n */\n";
    /** Saves `<prefix><name>.js` in the scratch folder; returns its module path without `.js`. */
    const save = (name, code) => {
      const id = file
        .create({
          contents: header + code,
          fileType: file.Type.JAVASCRIPT,
          folder: scratch.folderId,
          name: `${scratch.prefix}${name}.js`,
        })
        .save();
      const path = file.load({ id }).path;
      return `/${path.replace(/^\//, "").replace(/\.js$/, "")}`;
    };
    /** A JavaScript literal for `value`, safe to write into generated source. */
    const literal = (value) =>
      JSON.stringify(value).replace(
        /[<>/\u2028\u2029]/g,
        (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`,
      );
    const type = literal(scratch.recordType);
    const code = {
      control: () =>
        'define(["N/record"], (record) => ({ name: "control", create: typeof record.create }));\n',
      create: () =>
        `define(["N/record"], (record) => { const r = record.create({ type: ${type} }); return { name: "create", created: typeof r }; });\n`,
      load: () => {
        const target = record.create({ type: scratch.recordType });
        target.setValue({ fieldId: "name", value: `${scratch.prefix}target` });
        const id = Number(target.save());
        return `define(["N/record"], (record) => { const r = record.load({ type: ${type}, id: ${id} }); return { name: "load", loaded: typeof r }; });\n`;
      },
      search: () =>
        `define(["N/search"], (search) => { const rows = search.create({ type: ${type}, columns: ["internalid"] }).run().getRange({ start: 0, end: 1 }); return { name: "search", rows: rows.length }; });\n`,
    };

    let path;
    try {
      path = save(which, code[which]());
    } catch (e) {
      result.outcome = `SETUP THROWS: ${e.name}: ${e.message}`;
      return result;
    }
    result.outcome = "callback not called before require returned";
    try {
      require([path], (m) => {
        result.outcome =
          m === undefined ? "callback: undefined" : { callback: m };
      }, (e) => {
        result.outcome = `ERRBACK: ${e?.name}: ${e?.message}`;
      });
    } catch (e) {
      result.outcome = `THROWS: ${e.name}: ${e.message}`;
    }
    return result;
  },
}));
