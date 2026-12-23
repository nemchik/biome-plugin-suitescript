/**
 * Does setting both `clientScriptFileId` and `clientScriptModulePath` on a form
 * throw `PROPERTY_VALUE_CONFLICT`, in either order (#323)? Oracle's pages for
 * both properties say so, and `noConflictingClientScriptProps` reports the pair
 * as an error, but no test has shown it.
 *
 * Each case is a new form, so nothing carries over. The controls set each
 * property alone, and one property twice, to tell a conflict between the two
 * from a refusal of the value itself or of any second assignment. After each
 * case both properties are read back, to show which one is left when nothing
 * throws. An assistant and a list, for which the type definitions name the same
 * error, get one pair each.
 *
 * Nothing is saved: a file id is needed, not a new file. Three ids are tried, in
 * case NetSuite checks the id when it is set: a made-up one, the file of the
 * Suitelet that runs this probe, and the file of one 2.x client script the
 * account already has. The paths are a made-up one and this probe's own. The page
 * is never written, so no client script runs. No id or
 * file name is returned.
 *
 * `ADMI_CUSTOMSCRIPT` (SuiteScript) VIEW is for reading those two scripts' file
 * ids; log-blank-title declares the same set, so there is no new execution role.
 *
 * @NApiVersion 2.1
 * @scriptType Suitelet
 * @permission ADMI_CUSTOMSCRIPT VIEW
 * @rule noConflictingClientScriptProps
 */
define(["N/query", "N/runtime", "N/ui/serverWidget"], (query, runtime, ui) => ({
  run() {
    const result = {};
    // A message may name the account's client script: no file name, no id.
    const clean = (text) =>
      String(text)
        .replace(/[^\s'"]*\.js\b/g, "<file>")
        .replace(/\/?SuiteScripts[^'"]*/g, "<path>")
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

    const FILE = "clientScriptFileId";
    const PATH = "clientScriptModulePath";
    const ids = { "made-up id": 999999999 };
    const findId = (name, sql, params) => {
      try {
        const id = query
          .runSuiteQL({ params, query: sql })
          .asMappedResults()[0]?.scriptfile;
        if (id) ids[name] = Number(id);
        result[`${name} found`] = Boolean(id);
      } catch (e) {
        result[`${name} found`] = failure(e);
      }
    };
    findId(
      "own Suitelet's file",
      "SELECT scriptfile FROM script WHERE LOWER(scriptid) = ?",
      [String(runtime.getCurrentScript().id).toLowerCase()],
    );
    findId(
      "a client script's file",
      "SELECT scriptfile FROM script WHERE UPPER(scripttype) LIKE ? AND apiversion LIKE '2%' AND ROWNUM <= 1",
      ["CLIENT%"],
    );
    const paths = {
      "made-up path": "./ssv_no_such_client_script.js",
      "own path": "./probes/serverwidget-client-script-conflict.js",
    };

    /** A property's value as a label: ours, unset or another, never an id. */
    const label = (value, sets) => {
      if (value === null || value === undefined || value === "") {
        return value === "" ? "an empty string" : String(value);
      }
      return sets.some(([, set]) => String(set) === String(value))
        ? "the value set"
        : `another value, a ${typeof value}`;
    };
    /** Sets the properties in order on a new page object and says how each went. */
    const attempt = (key, create, sets) => {
      const out = {};
      result[key] = out;
      let page;
      try {
        page = create();
      } catch (e) {
        out.create = failure(e);
        return;
      }
      for (const [index, [property, value]] of sets.entries()) {
        const name = `${index + 1}. set ${property}`;
        try {
          page[property] = value;
          out[name] = "accepted";
        } catch (e) {
          out[name] = failure(e);
        }
      }
      for (const property of [FILE, PATH]) {
        try {
          out[`${property} after`] = label(
            page[property],
            sets.filter(([given]) => given === property),
          );
        } catch (e) {
          out[`${property} after`] = failure(e);
        }
      }
    };

    const form = () => ui.createForm({ title: "probe" });
    attempt("Form: nothing set (control)", form, []);
    for (const [idName, id] of Object.entries(ids)) {
      attempt(`Form: ${idName} alone (control)`, form, [[FILE, id]]);
    }
    for (const [pathName, path] of Object.entries(paths)) {
      attempt(`Form: ${pathName} alone (control)`, form, [[PATH, path]]);
    }
    const [lastName, lastId] = Object.entries(ids).slice(-1)[0];
    result["file id in the cases that name none"] = lastName;
    const ownPath = paths["own path"];
    attempt("Form: file id twice (control)", form, [
      [FILE, lastId],
      [FILE, lastId],
    ]);
    attempt("Form: path twice (control)", form, [
      [PATH, ownPath],
      [PATH, ownPath],
    ]);
    const pair = (kind, create, [idName, id], [pathName, path]) => {
      attempt(`${kind}: ${idName}, then ${pathName}`, create, [
        [FILE, id],
        [PATH, path],
      ]);
      attempt(`${kind}: ${pathName}, then ${idName}`, create, [
        [PATH, path],
        [FILE, id],
      ]);
    };
    for (const id of Object.entries(ids)) {
      for (const path of Object.entries(paths)) pair("Form", form, id, path);
    }
    const others = {
      Assistant: () => ui.createAssistant({ title: "probe" }),
      List: () => ui.createList({ title: "probe" }),
    };
    for (const [kind, create] of Object.entries(others)) {
      attempt(`${kind}: file id alone (control)`, create, [[FILE, lastId]]);
      attempt(`${kind}: own path alone (control)`, create, [[PATH, ownPath]]);
      pair(kind, create, ["file id", lastId], ["own path", ownPath]);
    }
    return result;
  },
}));
