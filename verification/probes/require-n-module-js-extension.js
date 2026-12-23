/**
 * Does NetSuite load a built-in module named with `.js`, such as `N/file.js`
 * (#323)? `define(["N/file.js"])` gets two findings: `noUnknownModules` calls the
 * module invalid and `noModuleExtensions` calls the extension a convention.
 * amd-module-loading showed that a file in the File Cabinet loads by either name;
 * a built-in module was not tried. NetSuite's own errors add `.js` to a name
 * (`Module does not exist: N/types.js`), so either answer is possible.
 *
 * IN A `define` LIST. A refused dependency in the probe's own list would stop the
 * runner from loading, so the probe saves small modules in the scratch folder, one
 * for each list: `N/file.js`, `N/compress.js`, the same two without `.js` (the
 * control), and `N/doesnotexist` with and without `.js` (the control for a
 * refusal). It loads each with `require([path], callback)` and reports what the
 * module got for its dependency. These come first, before anything asks for the
 * `.js` names. The probe deletes each file by its id in a `finally`; the host then
 * deletes any scratch file of this run that is left. When a delete fails, the
 * output says how to find the file.
 *
 * IN A `require` CALL. Each module is asked for in this order: `require("N/x.js")`
 * with a single name; `require(["N/x.js"], callback)`; `require(["N/x"],
 * callback)`, the control; and the single name again. One `.js` module is also
 * used, to show that it works and is not only an object. `N/file` comes last and
 * says the least, since the saved modules asked for its `.js` name already.
 *
 * A module that loads is compared with the control: the same object, or the same
 * member names. The host may have loaded some plain names for other probes.
 * `N/compress`, `N/xml` and `N/currency` are in no probe's `define` list.
 *
 * NOT COVERED:
 * - An entry script's own `define` list, at upload and script record creation.
 *   The saved modules are libraries, with no script type: that one saves shows only
 *   that the File Cabinet takes the file, not that NetSuite creates a script record
 *   from such an entry script.
 * - Client scripts, and scripts that run as 2.0.
 *
 * `@writes` because it saves files with `N/file`. A `.js` save needs Allow JS /
 * HTML Uploads. It calls no member of `N/record` or `N/search`.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @permission ADMI_ALLOW_JS_HTML_UPLOAD FULL
 * @timeout 45
 * @rule noModuleExtensions
 * @rule noUnknownModules
 */
define(["N/file", "require"], (file, localRequire) => ({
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

    /** Runs one load: the module it gave, if any, and what happened in words. */
    const attempt = (load) => {
      try {
        const { module, called } = load();
        if (module === undefined || module === null) {
          return { said: `${called}, gave ${module}` };
        }
        return {
          module,
          said: `${called}, gave ${typeof module} with ${Object.keys(module).length} members`,
        };
      } catch (e) {
        return { said: `THROWS: ${e?.name}: ${String(e?.message)}` };
      }
    };
    const single = (load, name) =>
      attempt(() => ({ called: "returned", module: load(name) }));
    const listed = (load, name) =>
      attempt(() => {
        const state = { called: "no callback before require returned" };
        load(
          [name],
          (module) => {
            state.called = "callback";
            state.module = module;
          },
          (e) => {
            state.called = `ERRBACK: ${e?.name}: ${String(e?.message)}`;
          },
        );
        return state;
      });
    const compared = (module, control) => {
      if (!module || !control)
        return "not comparable: one of them did not load";
      if (module === control) return "the same object";
      const names = (of) => Object.keys(of).sort().join();
      return names(module) === names(control)
        ? "another object with the same member names"
        : "another object with other member names";
    };

    /** An error can name the file by its path or its id. */
    const clean = (text) =>
      String(text)
        .split(scratch.prefix)
        .join("<prefix>")
        .replace(/\d{3,}/g, "<N>");
    const inDefine = {};
    const savedIds = [];
    /** Saves a module whose define list is `name` alone, loads it and says what it got. */
    const dependencyOf = (label, name) => {
      let path;
      try {
        const id = file
          .create({
            contents: `/**\n * @NApiVersion 2.1\n */\ndefine(["${name}"], (dependency) => ({ dependency, ran: true }));\n`,
            fileType: file.Type.JAVASCRIPT,
            folder: scratch.folderId,
            name: `${scratch.prefix}define-${savedIds.length + 1}.js`,
          })
          .save();
        savedIds.push(id);
        path = `/${file.load({ id }).path.replace(/^\//, "").replace(/\.js$/, "")}`;
      } catch (e) {
        inDefine[label] = `SAVE THROWS: ${e?.name}: ${clean(e?.message)}`;
        return undefined;
      }
      const { module, said } = listed(localRequire, path);
      if (!module?.ran) {
        inDefine[label] = `the module did not load: ${clean(said)}`;
        return undefined;
      }
      const { dependency } = module;
      inDefine[label] =
        dependency === undefined || dependency === null
          ? `the module loaded, its dependency is ${dependency}`
          : `the module loaded, its dependency is ${typeof dependency} with ${Object.keys(dependency).length} members`;
      return dependency;
    };
    try {
      for (const name of ["N/file", "N/compress"]) {
        const js = dependencyOf(`define(["${name}.js"])`, `${name}.js`);
        const plain = dependencyOf(`define(["${name}"]) (control)`, name);
        inDefine[`${name}: the .js dependency against the control`] = compared(
          js,
          plain,
        );
      }
      for (const name of ["N/doesnotexist.js", "N/doesnotexist"]) {
        dependencyOf(`define(["${name}"]) (control, should be refused)`, name);
      }
    } catch (e) {
      inDefine["stopped early"] = `THROWS: ${e?.name}: ${clean(e?.message)}`;
    } finally {
      const failed = [];
      for (const id of savedIds) {
        try {
          file.delete({ id });
        } catch (e) {
          failed.push(`${e?.name}: ${clean(e?.message)}`);
        }
      }
      inDefine["files saved"] = savedIds.length;
      inDefine["files deleted"] = savedIds.length - failed.length;
      if (failed.length > 0) {
        inDefine["refused deletes"] = failed;
        inDefine["to find what is left"] =
          "the host tries again after this run and warns if it fails too; then look in the scratch folder under the runner's SuiteScripts folder for files named ssv-...-define-<number>.js";
      }
    }
    result["in a define list"] = inDefine;

    const ask = (load, name) => {
      const withJs = `${name}.js`;
      const cold = single(load, withJs);
      const js = listed(load, withJs);
      const plain = listed(load, name);
      const again = single(load, withJs);
      return {
        module: js.module,
        report: {
          'require("<name>.js"), after both': again.said,
          'require("<name>.js"), first': cold.said,
          'require(["<name>.js"], callback)': js.said,
          'require(["<name>"], callback) (control)': plain.said,
          "the .js module against the control": compared(
            js.module,
            plain.module,
          ),
        },
      };
    };

    const loaded = {};
    for (const name of [
      "N/xml",
      "N/currency",
      "N/record",
      "N/search",
      "N/format",
      "N/runtime",
      "N/ui/serverWidget",
      "N/crypto/random",
      "N/file",
    ]) {
      const { module, report } = ask(localRequire, name);
      loaded[name] = module;
      result[name] = report;
    }

    // Is what `.js` gave usable? A parse of made-up text, which reads no data.
    const format = loaded["N/format"];
    try {
      result["N/format.js used: parse of the text 1234.5"] = format
        ? format.parse({ type: format.Type.FLOAT, value: "1234.5" })
        : "not loaded";
    } catch (e) {
      result["N/format.js used: parse of the text 1234.5"] =
        `THROWS: ${e?.name}: ${String(e?.message)}`;
    }

    // The global require, which a script that does not list "require" calls.
    result["N/error, with the global require"] = ask(require, "N/error").report;

    result["N/doesnotexist (control, should be refused)"] = ask(
      localRequire,
      "N/doesnotexist",
    ).report;
    return result;
  },
}));
