/**
 * Does setting both `clientScriptFileId` and `clientScriptModulePath` on a form,
 * an assistant or a list throw `PROPERTY_VALUE_CONFLICT`, in either order (#347)?
 * Oracle's pages for both properties say so, and `noConflictingClientScriptProps`
 * reports the pair as an error. serverwidget-client-script-conflict could not
 * tell: it had no File Cabinet permission and no path that resolves, so neither
 * property was ever set (automation.md, lesson 39).
 *
 * So this probe saves small client scripts in the scratch folder and reads their
 * real ids and paths from `N/file`. They exist while the probe runs, and the host
 * deletes them afterwards. Which form of a path NetSuite accepts is not known, so
 * several are tried, each alone and each caught on its own.
 *
 * The cases that answer the question come first, for a form, an assistant and a
 * list in turn: each property alone, trying forms until one is accepted, then
 * those two values in both orders. If the saved script cannot be set, a library
 * that the deploy put beside the Suitelet host is tried in its place. `answered`
 * says for each kind of page whether both orders ran with values that work alone;
 * where it is false, nothing is proved.
 *
 * The rest follows while the time budget lasts: the other forms alone, the id of
 * one file with the path of another (in case only different files conflict), the
 * deployed library, and one property set twice, which tells a conflict from a
 * refusal of any second value. `skipped` lists what the budget left out. Each
 * case is a new page object, and both properties are read back after it.
 *
 * `--param page=all` runs every kind of page; `Form`, `Assistant` or `List` runs
 * one, for a rerun when the budget skipped cases.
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
 * @param page ^(all|Form|Assistant|List)$
 * @rule noConflictingClientScriptProps
 */
define(["N/file", "N/ui/serverWidget"], (file, ui) => ({
  run({ page: wanted }, { scratch }) {
    // The host's sweep, the saves and the cleanup share the 45 seconds.
    const BUDGET_MS = 25000;
    const started = Date.now();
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
    /** Notes a file's id and path, in the forms to try, likeliest first. */
    const addFile = (label, find) => {
      try {
        const { id, path, relative } = find();
        const bare = String(path).replace(/^\//, "");
        const module = bare.replace(/\.js$/, "");
        files[label] = {
          ids: [
            ["id, a number", Number(id)],
            ["id, a string", String(id)],
          ],
          paths: [
            ["path, /SuiteScripts/x.js", `/${bare}`],
            ["path, SuiteScripts/x.js", bare],
            ["path, ./x.js from the host's folder", relative],
            ["path, /SuiteScripts/x", `/${module}`],
            ["path, SuiteScripts/x", module],
          ],
        };
        setup[label] = "found";
      } catch (e) {
        setup[label] = failure(e);
      }
    };
    const saveClientScript = (name) => () => {
      const fileName = `${scratch.prefix}${name}.js`;
      const id = file
        .create({
          contents:
            "/**\n * @NApiVersion 2.1\n * @NScriptType ClientScript\n */\ndefine([], () => ({ pageInit: () => undefined }));\n",
          fileType: file.Type.JAVASCRIPT,
          folder: scratch.folderId,
          name: fileName,
        })
        .save();
      const { path } = file.load({ id });
      return { id, path, relative: `./scratch/${fileName}` };
    };
    const A = "client script A";
    const B = "client script B";
    const LIBRARY = "deployed library";
    addFile(A, saveClientScript("client-a"));
    addFile(LIBRARY, () => {
      // Every deploy writes this file; the hosts load it.
      const path = "/SuiteScripts/suitescript-verify/scratch.js";
      return { id: file.load({ id: path }).id, path, relative: "./scratch.js" };
    });

    /** A property's value as a label: ours, unset or another, never the value. */
    const describe = (value, sets) => {
      if (value === null || value === undefined || value === "") {
        return value === "" ? "an empty string" : String(value);
      }
      return sets.some(([, set]) => String(set) === String(value))
        ? "the value set"
        : `another value, a ${typeof value}`;
    };
    const skipped = [];
    result.skipped = skipped;
    /** Sets the properties in order on a new page; returns whether every one was accepted. */
    const attempt = (key, create, sets) => {
      if (Date.now() - started > BUDGET_MS) {
        skipped.push(key);
        return false;
      }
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

    const kinds = [
      ["Form", (options) => ui.createForm(options)],
      ["Assistant", (options) => ui.createAssistant(options)],
      ["List", (options) => ui.createList(options)],
    ].filter(([kind]) => wanted === "all" || wanted === kind);
    const answered = {};
    result.answered = answered;
    /** The first form of each file's id and path that a kind of page accepted. */
    const works = {};
    const tried = new Set();
    /** Tries one form alone, once, and remembers the first that is accepted. */
    const alone = (kind, create, label, property, [form, value]) => {
      const key = `${kind}: ${label}, ${form}, alone (control)`;
      if (tried.has(key)) return;
      tried.add(key);
      if (attempt(key, create, [[property, value]])) {
        works[`${kind} ${label} ${property}`] ??= [form, value];
      }
    };
    const working = (kind, label, property) =>
      works[`${kind} ${label} ${property}`];
    /** Sets both in each order; returns whether both orders ran with values that work alone. */
    const pair = (kind, create, idLabel, pathLabel) => {
      const id = working(kind, idLabel, ID);
      const path = working(kind, pathLabel, PATH);
      if (!id || !path) return false;
      const name = `${idLabel} (${id[0]})`;
      const other = `${pathLabel} (${path[0]})`;
      const keys = [
        `${kind}: ${name}, then ${other}`,
        `${kind}: ${other}, then ${name}`,
      ];
      const sets = [
        [ID, id[1]],
        [PATH, path[1]],
      ];
      attempt(keys[0], create, sets);
      attempt(keys[1], create, sets.toReversed());
      return keys.every((key) => key in result);
    };

    // First what answers the question, on every kind of page.
    for (const [kind, create] of kinds) {
      answered[kind] = false;
      for (const label of [A, LIBRARY]) {
        if (!files[label] || answered[kind]) continue;
        for (const [property, forms] of [
          [ID, files[label].ids],
          [PATH, files[label].paths],
        ]) {
          for (const form of forms) {
            if (working(kind, label, property)) break;
            alone(kind, create, label, property, form);
          }
        }
        answered[kind] = pair(kind, create, label, label);
      }
    }
    // Then the rest, while there is time.
    if (Date.now() - started <= BUDGET_MS) {
      addFile(B, saveClientScript("client-b"));
    } else skipped.push(B);
    for (const [kind, create] of kinds) {
      attempt(`${kind}: nothing set (control)`, create, []);
      const id = working(kind, A, ID) ?? working(kind, LIBRARY, ID);
      const path = working(kind, A, PATH) ?? working(kind, LIBRARY, PATH);
      for (const [name, property, value] of [
        ["id", ID, id],
        ["path", PATH, path],
      ]) {
        if (!value) continue;
        attempt(`${kind}: the ${name} twice (control)`, create, [
          [property, value[1]],
          [property, value[1]],
        ]);
      }
      for (const [label, { ids, paths }] of Object.entries(files)) {
        for (const form of ids) alone(kind, create, label, ID, form);
        for (const form of paths) alone(kind, create, label, PATH, form);
      }
      pair(kind, create, A, B);
      if (
        !Object.keys(result).some((key) =>
          key.startsWith(`${kind}: ${LIBRARY} (`),
        )
      ) {
        pair(kind, create, LIBRARY, LIBRARY);
      }
    }
    return result;
  },
}));
