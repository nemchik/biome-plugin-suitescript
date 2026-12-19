/**
 * What happens when a 2.1 entry script loads a library with a bad header tag or
 * a dependency that does not exist (#257, the minimal preset)? Each case is a
 * library written into the scratch folder and loaded with `require` inside a
 * try/catch, as in amd-module-loading, so a failure stays in its own case:
 * - the script type value is `Bogus` (requireScriptType: does a library with
 *   an unsupported value load, or fail the way an invalid version value does,
 *   docs/verification/results/apiversion-tag-in-library-body.md?);
 * - the version tag, then the script type tag, with no value
 *   (requireApiVersion, requireScriptType);
 * - `N/types` and `N/doesnotexist` as `define` dependencies (noInvalidModules:
 *   n-types-load loaded `N/types` only with a `require` inside an entry
 *   point).
 * Tag names are spelled out only inside the library strings, never in this
 * block's description (automation.md, lesson 17). `@writes` because it saves
 * files with `N/file`; Allow JS / HTML Uploads is needed for a `.js` save
 * (lesson 11).
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @permission ADMI_ALLOW_JS_HTML_UPLOAD FULL
 * @timeout 45
 * @rule requireApiVersion
 * @rule requireScriptType
 * @rule noInvalidModules
 * @rule requireValidApiVersion
 * @rule noUnsupportedScriptType
 * @rule noUnknownModuleDependency
 */
define(["N/file", "require"], (file, require) => ({
  run(_params, { scratch }) {
    const result = {};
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
    /** Saves `<prefix><name>.js` in the scratch folder; returns its module path without `.js`. */
    const save = (name, contents) => {
      const id = file
        .create({
          contents,
          fileType: file.Type.JAVASCRIPT,
          folder: scratch.folderId,
          name: `${scratch.prefix}${name}.js`,
        })
        .save();
      const path = file.load({ id }).path;
      return `/${path.replace(/^\//, "").replace(/\.js$/, "")}`;
    };
    /** Loads one module with require and describes what happened. */
    const load = (id) => {
      let outcome = "callback not called before require returned";
      try {
        require([id], (m) => {
          outcome = m === undefined ? "callback: undefined" : { callback: m };
        }, (e) => {
          outcome = `ERRBACK: ${e?.name}: ${e?.message}`;
        });
      } catch (e) {
        outcome = `THROWS: ${e.name}: ${e.message}`;
      }
      return outcome;
    };
    /** Saves a library and loads it, reporting a failed save on its own. */
    const saveAndLoad = (key, name, contents) => {
      let path;
      try {
        path = save(name, contents);
      } catch (e) {
        result[key] = `SAVE THROWS: ${e.name}: ${e.message}`;
        return;
      }
      result[key] = load(path);
    };
    const body = (name) => `define([], () => ({ name: "${name}" }));\n`;

    saveAndLoad(
      "control: version 2.1, no script type",
      "control",
      `/**\n * @NApiVersion 2.1\n */\n${body("control")}`,
    );
    saveAndLoad(
      "script type value Bogus",
      "type-bogus",
      `/**\n * @NApiVersion 2.1\n * @NScriptType Bogus\n */\n${body("type-bogus")}`,
    );
    saveAndLoad(
      "version tag with no value",
      "version-empty",
      `/**\n * @NApiVersion\n */\n${body("version-empty")}`,
    );
    saveAndLoad(
      "script type tag with no value",
      "type-empty",
      `/**\n * @NApiVersion 2.1\n * @NScriptType\n */\n${body("type-empty")}`,
    );
    saveAndLoad(
      "N/types as a define dependency",
      "dep-types",
      `/**\n * @NApiVersion 2.1\n */\ndefine(["N/types"], (t) => ({ name: "dep-types", dep: typeof t }));\n`,
    );
    saveAndLoad(
      "N/doesnotexist as a define dependency",
      "dep-missing",
      `/**\n * @NApiVersion 2.1\n */\ndefine(["N/doesnotexist"], (t) => ({ name: "dep-missing", dep: typeof t }));\n`,
    );
    return result;
  },
}));
