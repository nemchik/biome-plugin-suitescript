/**
 * Does setting both `clientScriptFileId` and `clientScriptModulePath` on a form,
 * an assistant or a list throw `PROPERTY_VALUE_CONFLICT`, in either order (#347)?
 * Oracle's pages for both properties say so, and `noConflictingClientScriptProps`
 * reports the pair as an error. serverwidget-client-script-conflict could not
 * tell: it had no File Cabinet permission and no path that resolves, so neither
 * property was ever set (automation.md, lesson 39).
 *
 * So this probe first saves two small client scripts, A and B, in the scratch
 * folder, and reads their real ids and paths from `N/file`. They exist while the
 * probe runs, and the host deletes them afterwards. For each kind of page:
 * - the controls set each property alone: the id as a number and as a string,
 *   and the path in five forms, since which form NetSuite accepts is not known.
 *   The same is done with a file the deploy itself put beside the Suitelet host,
 *   in case a file saved a moment ago cannot be found by path yet;
 * - the pairs use the first id form and the first path form that worked alone,
 *   in both orders, once with the id and the path of one file and once with the
 *   id of A and the path of B, in case only different files conflict. The same
 *   pairs are done for the deployed file;
 * - one property set twice tells a conflict from a refusal of any second value.
 * Each case is a new page object, and both properties are read back after it.
 * `answered` says for each kind whether a pair started from two values that work
 * alone; if it is false, the pairs of that kind prove nothing.
 *
 * The page is never written, so no client script runs, and an error that comes
 * only when a page is written is not seen. No id, path or file name is returned.
 *
 * `@writes` because it saves files with `N/file`; Allow JS / HTML Uploads is
 * needed for a `.js` save (lesson 11). A writing probe holds Documents and Files
 * at FULL, which the id needs at some level. It is the same set as
 * library-load-tags-and-modules, so no new execution role.
 *
 * @NApiVersion 2.1
 * @scriptType Suitelet
 * @writes
 * @permission ADMI_ALLOW_JS_HTML_UPLOAD FULL
 * @timeout 45
 * @rule noConflictingClientScriptProps
 */
define(["N/file", "N/ui/serverWidget"], (file, ui) => ({
  run(_params, { scratch }) {
    const result = {};
    // A message may name a file: no path, name or id is returned.
    const clean = (text) =>
      String(text)
        .replace(/\/?SuiteScripts[^'"\s]*/gi, "<path>")
        .replace(/[^\s'"]*\.js\b/g, "<file>")
        .replace(/[^\s'"]*ssv-[^\s'"]*/g, "<file>")
        .replace(/\d{3,}/g, "<N>")
        .slice(0, 300);
    const failure = (e) => `THROWS: ${e?.name}: ${clean(e?.message)}`;
    // Engine report: docs/verification/automation.md, "Engine report".
    result.engine = {
      graal: typeof Graal,
      guess:
        typeof Object.prototype.toSource === "function"
          ? "2.0"
          : typeof Promise === "function"
            ? "2.1"
            : "unknown",
      promise: typeof Promise,
      toSource: typeof Object.prototype.toSource,
    };

    const ID = "clientScriptFileId";
    const PATH = "clientScriptModulePath";
    const setup = {};
    result.setup = setup;
    const files = {};
    /** Notes a file's id and path, in the forms to try, under its label. */
    const addFile = (label, find) => {
      try {
        const { id, path } = find();
        const bare = String(path).replace(/^\//, "");
        const parts = bare.split("/");
        const module = bare.replace(/\.js$/, "");
        files[label] = {
          folder: parts.slice(0, -1).join("/"),
          ids: { "id, a number": Number(id), "id, a string": String(id) },
          paths: {
            "path, /SuiteScripts/x": `/${module}`,
            "path, /SuiteScripts/x.js": `/${bare}`,
            "path, SuiteScripts/x": module,
            "path, SuiteScripts/x.js": bare,
          },
        };
        setup[label] = "found";
      } catch (e) {
        setup[label] = failure(e);
      }
    };
    const saveClientScript = (name) => () => {
      const id = file
        .create({
          contents:
            "/**\n * @NApiVersion 2.1\n * @NScriptType ClientScript\n */\ndefine([], () => ({ pageInit: () => undefined }));\n",
          fileType: file.Type.JAVASCRIPT,
          folder: scratch.folderId,
          name: `${scratch.prefix}${name}.js`,
        })
        .save();
      return { id, path: file.load({ id }).path };
    };
    addFile("client script A", saveClientScript("client-a"));
    addFile("client script B", saveClientScript("client-b"));
    const saved = files["client script A"] ?? files["client script B"];
    if (saved) {
      // The scratch folder is in the runner's folder, where the Suitelet host is.
      const host = saved.folder.split("/").slice(0, -1).join("/");
      addFile("deployed library", () => {
        const { id, path } = file.load({ id: `${host}/scratch.js` });
        return { id, path };
      });
      const relative = {
        "client script A": `./scratch/${scratch.prefix}client-a.js`,
        "client script B": `./scratch/${scratch.prefix}client-b.js`,
        "deployed library": "./scratch.js",
      };
      for (const [label, path] of Object.entries(relative)) {
        if (files[label]) {
          files[label].paths["path, ./x.js from the host's folder"] = path;
        }
      }
    }

    /** A property's value as a label: ours, unset or another, never the value. */
    const describe = (value, sets) => {
      if (value === null || value === undefined || value === "") {
        return value === "" ? "an empty string" : String(value);
      }
      return sets.some(([, set]) => String(set) === String(value))
        ? "the value set"
        : `another value, a ${typeof value}`;
    };
    /** Sets the properties in order on a new page; returns whether every one was accepted. */
    const attempt = (key, create, sets) => {
      const out = {};
      result[key] = out;
      let accepted = true;
      let page;
      try {
        page = create({ title: "probe" });
      } catch (e) {
        out.create = failure(e);
        return false;
      }
      for (const [index, [property, value]] of sets.entries()) {
        const name = `${index + 1}. set ${property}`;
        try {
          page[property] = value;
          out[name] = "accepted";
        } catch (e) {
          out[name] = failure(e);
          accepted = false;
        }
      }
      for (const property of [ID, PATH]) {
        try {
          out[`${property} after`] = describe(
            page[property],
            sets.filter(([given]) => given === property),
          );
        } catch (e) {
          out[`${property} after`] = failure(e);
        }
      }
      return accepted;
    };

    const kinds = {
      Assistant: (options) => ui.createAssistant(options),
      Form: (options) => ui.createForm(options),
      List: (options) => ui.createList(options),
    };
    const answered = {};
    result.answered = answered;
    for (const [kind, create] of Object.entries(kinds)) {
      answered[kind] = false;
      attempt(`${kind}: nothing set (control)`, create, []);
      /** Tries every form of a file's id or path alone; gives the first accepted, else the first. */
      const works = {};
      const alone = (label, property, forms) => {
        let best;
        for (const [form, value] of Object.entries(forms)) {
          const ok = attempt(
            `${kind}: ${label}, ${form}, alone (control)`,
            create,
            [[property, value]],
          );
          if (ok && !best) best = { form, ok, value };
        }
        const [form, value] = Object.entries(forms)[0];
        return best ?? { form, ok: false, value };
      };
      for (const [label, { ids, paths }] of Object.entries(files)) {
        works[label] = {
          id: alone(label, ID, ids),
          path: alone(label, PATH, paths),
        };
      }
      const pair = (idLabel, pathLabel) => {
        const id = works[idLabel]?.id;
        const path = works[pathLabel]?.path;
        if (!id || !path) return;
        if (id.ok && path.ok) answered[kind] = true;
        const name = `${idLabel} (${id.form})`;
        const other = `${pathLabel} (${path.form})`;
        attempt(`${kind}: ${name}, then ${other}`, create, [
          [ID, id.value],
          [PATH, path.value],
        ]);
        attempt(`${kind}: ${other}, then ${name}`, create, [
          [PATH, path.value],
          [ID, id.value],
        ]);
      };
      pair("client script A", "client script A");
      pair("client script A", "client script B");
      pair("deployed library", "deployed library");
      const first = works["client script A"] ?? works["client script B"];
      if (first) {
        attempt(`${kind}: the id twice (control)`, create, [
          [ID, first.id.value],
          [ID, first.id.value],
        ]);
        attempt(`${kind}: the path twice (control)`, create, [
          [PATH, first.path.value],
          [PATH, first.path.value],
        ]);
      }
    }
    return result;
  },
}));
