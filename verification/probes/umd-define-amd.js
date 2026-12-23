/**
 * Is `define.amd` truthy in a NetSuite server script, so that a UMD wrapper
 * takes its AMD branch? `noUnavailableServerGlobals` skips the branches a UMD
 * wrapper never reaches on a server, and src/lib/global-checks.ts takes
 * `define.amd` as true, as the AMD specification asks.
 *
 * It reads `define` in three places: while this probe loads, while `run` runs,
 * and at the top of a library written to the scratch folder. It then loads two
 * UMD libraries, one that asks for AMD first and one that asks for CommonJS
 * first (the order bundlers write), and reports which branch ran. A wrapper that
 * finds neither throws, which is reported as such.
 *
 * `@writes` because it saves files with `N/file`; the host deletes them after
 * the run. A `.js` save needs Allow JS / HTML Uploads.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @permission ADMI_ALLOW_JS_HTML_UPLOAD FULL
 * @timeout 45
 * @rule noUnavailableServerGlobals
 */
define(["N/file", "require"], (file, require) => {
  const readDefine = () => {
    try {
      if (typeof define !== "function") return { define: typeof define };
      const { amd } = define;
      return {
        define: "function",
        "define.amd": amd === null ? "null" : typeof amd,
        "define.amd is truthy": Boolean(amd),
        "define.amd keys":
          amd && typeof amd === "object" ? Object.keys(amd).sort() : "none",
      };
    } catch (e) {
      return `THROWS: ${e?.name}: ${e?.message}`;
    }
  };
  const whileLoading = readDefine();

  return {
    run(_params, { scratch }) {
      const result = {};
      const clean = (text) =>
        String(text).split(scratch.prefix).join("<prefix>");
      const t = (key, fn) => {
        try {
          result[key] = fn();
        } catch (e) {
          result[key] = `THROWS: ${e?.name}: ${clean(e?.message)}`;
        }
      };
      // Engine report: docs/verification/automation.md, "Engine report".
      t("engine", () => ({
        graal: typeof Graal,
        guess:
          typeof Object.prototype.toSource === "function"
            ? "2.0"
            : typeof Promise === "function"
              ? "2.1"
              : "unknown",
        promise: typeof Promise,
        toSource: typeof Object.prototype.toSource,
      }));
      result["probe, while loading"] = whileLoading;
      result["probe, in run"] = readDefine();

      /** Saves a 2.1 library in the scratch folder and loads it. */
      const saveAndLoad = (name, code) => {
        const id = file
          .create({
            contents: `/**\n * @NApiVersion 2.1\n */\n${code}`,
            fileType: file.Type.JAVASCRIPT,
            folder: scratch.folderId,
            name: `${scratch.prefix}${name}.js`,
          })
          .save();
        const path = file.load({ id }).path.replace(/^\//, "");
        let outcome = "callback not called before require returned";
        require([`/${path.replace(/\.js$/, "")}`], (m) => {
          outcome = m === undefined ? "loaded as undefined" : m;
        }, (e) => {
          outcome = `ERRBACK: ${e?.name}: ${clean(e?.message)}`;
        });
        return outcome;
      };

      t("library, at its top level", () =>
        saveAndLoad(
          "globals",
          [
            "const seen = {",
            "  define: typeof define,",
            '  "define.amd": typeof define === "function" ? typeof define.amd : "no define",',
            '  "define.amd is truthy": typeof define === "function" && Boolean(define.amd),',
            "  exports: typeof exports,",
            "  module: typeof module,",
            "  require: typeof require,",
            "};",
            "define([], () => seen);",
            "",
          ].join("\n"),
        ),
      );
      const amd =
        'typeof define === "function" && define.amd ? define([], factory("AMD"))';
      const commonJs =
        'typeof exports === "object" && typeof module !== "undefined" ? (module.exports = factory("CommonJS")())';
      const neither =
        '(() => { throw new Error("neither AMD nor CommonJS was found"); })()';
      const wrapper = (branches) =>
        `((factory) => { ${[...branches, neither].join(" : ")}; })((branch) => () => ({ branch }));\n`;
      t("UMD wrapper, AMD first", () =>
        saveAndLoad("umd-amd-first", wrapper([amd, commonJs])),
      );
      t("UMD wrapper, CommonJS first", () =>
        saveAndLoad("umd-commonjs-first", wrapper([commonJs, amd])),
      );
      return result;
    },
  };
});
