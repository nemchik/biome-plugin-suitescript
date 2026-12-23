/**
 * Does NetSuite load a built-in module named with `.js`, such as `N/file.js`
 * (#323)? `define(["N/file.js"])` gets two findings: `noUnknownModules` calls the
 * module invalid and `noModuleExtensions` calls the extension a convention.
 * amd-module-loading showed that a file in the File Cabinet loads by either name;
 * a built-in module was not tried. NetSuite's own errors add `.js` to a name
 * (`Module does not exist: N/types.js`), so either answer is possible.
 *
 * SAVES NOTHING. Every load is a `require` call inside `run()`. Each module is
 * asked for in this order: `require("N/x.js")` with a single name, before anything
 * loaded it by that name; `require(["N/x.js"], callback)`; `require(["N/x"],
 * callback)`, the control; and the single name again. A module that loads is
 * compared with the control: the same object, or the same member names. One `.js`
 * module is also used, to show that it works and is not only an object.
 * `N/doesnotexist`, with and without `.js`, is the control for a refusal.
 *
 * Some of these modules are dependencies of other probes, so the host may have
 * loaded their plain names already. `N/xml` and `N/currency` are in no probe, so
 * their `.js` names are asked for first of all.
 *
 * NOT COVERED:
 * - `N/file.js` in a `define` dependency list. The runner loads every probe, so a
 *   refused dependency here would stop them all, and a module of its own has to be
 *   saved as a file first. `define` and `require([...])` agreed on a file's `.js`
 *   name (amd-module-loading) and on refusing an unknown `N/` module
 *   (library-load-tags-and-modules), which suggests but does not show that they
 *   agree here.
 * - An entry script that lists one, at upload and script record creation.
 * - Client scripts, and scripts that run as 2.0.
 *
 * `@writes` only because the package counts a module name it does not know
 * (`N/file.js`) and `N/file` as writing. No member of `N/file` or `N/record` is
 * called.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @rule noModuleExtensions
 * @rule noUnknownModules
 */
define(["require"], (localRequire) => ({
  run() {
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
      "N/file",
      "N/record",
      "N/search",
      "N/format",
      "N/runtime",
      "N/ui/serverWidget",
      "N/crypto/random",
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
