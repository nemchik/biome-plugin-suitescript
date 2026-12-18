/**
 * Do three `error` rules describe code that fails on the server?
 * - noAmdName: a named `define` (eslint-plugin-amd's `no-name`).
 * - noModuleExtensions: `.js` in a dependency name (`no-module-extensions`).
 * - noNativeIterators: the SAFE guide says generators and `Symbol.iterator`
 *   "fail in GraalJS". This probe disproved that and the rule was dropped
 *   (docs/verification/results/amd-module-loading.md); the cases stay as the
 *   evidence.
 * A probe that broke at load time would take its host down, so the probe
 * writes each case as a small module into the scratch folder and loads it with
 * `require` (synchronous on the server, Oracle's require Function page), in a
 * try/catch. Each written module is tagged 2.1, so the version a module runs
 * as is not a variable here (#225 probes untagged modules). A `.../anon` plain
 * module is the control. `@writes` because it saves files with `N/file`; the
 * host deletes them after the run. Saving a `.js` file needs Allow JS / HTML
 * Uploads on top of the scratch area's Documents and Files (FULL): without it
 * every save threw INSUFFICIENT_PERMISSION at 2026.2 (#228). It is a setup
 * permission, declared at FULL as the package writes its own setup keys.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @permission ADMI_ALLOW_JS_HTML_UPLOAD FULL
 * @timeout 45
 * @rule noAmdName
 * @rule noModuleExtensions
 */
define(["N/file", "require"], (file, require) => ({
  run(_params, { scratch }) {
    const result = {};
    const t = (key, fn) => {
      try {
        result[key] = fn();
      } catch (e) {
        result[key] = `THROWS: ${e.name}: ${e.message}`;
      }
    };
    const engineSource = [
      "{",
      "  graal: typeof Graal,",
      '  guess: typeof Object.prototype.toSource === "function" ? "2.0" : typeof Promise === "function" ? "2.1" : "unknown",',
      "  promise: typeof Promise,",
      "  toSource: typeof Object.prototype.toSource,",
      "}",
    ].join("\n");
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

    const header = "/**\n * @NApiVersion 2.1\n */\n";
    /** Saves `<prefix><name>.js` in the scratch folder; returns its module path without `.js`. */
    const save = (name, body) => {
      const id = file
        .create({
          contents: header + body,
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
    /** Saves a module and loads it, reporting a failed save on its own. */
    const saveAndLoad = (key, name, body, loadAs = (path) => path) => {
      let path;
      try {
        path = save(name, body);
      } catch (e) {
        result[key] = `SAVE THROWS: ${e.name}: ${e.message}`;
        return undefined;
      }
      result[key] = load(loadAs(path));
      return path;
    };
    const plain = (name) =>
      `define([], () => ({ name: "${name}", engine: ${engineSource} }));\n`;

    // Control: an anonymous module.
    const anonPath = saveAndLoad(
      "anonymous define (control)",
      "anon",
      plain("anon"),
    );
    const dir = anonPath
      ? anonPath.slice(0, anonPath.lastIndexOf("/"))
      : undefined;

    // noAmdName
    saveAndLoad(
      "named define, name unrelated to the path",
      "named",
      `define("ssv_probe_named_module", [], () => ({ name: "named" }));\n`,
    );
    t("require by the define name after loading it", () =>
      load("ssv_probe_named_module"),
    );
    if (dir) {
      const own = `${dir}/${scratch.prefix}named-as-path`;
      saveAndLoad(
        "named define, name equal to its own path",
        "named-as-path",
        `define("${own}", [], () => ({ name: "named-as-path" }));\n`,
      );
    }

    // noModuleExtensions
    saveAndLoad(
      "extension target (control)",
      "ext-target",
      plain("ext-target"),
    );
    saveAndLoad(
      "define dependency with .js",
      "dep-ext",
      `define(["./${scratch.prefix}ext-target.js"], (d) => ({ name: "dep-ext", dep: d === undefined ? "undefined" : d.name }));\n`,
    );
    saveAndLoad(
      "no-extension target (control)",
      "noext-target",
      plain("noext-target"),
    );
    saveAndLoad(
      "define dependency without .js (control)",
      "dep-noext",
      `define(["./${scratch.prefix}noext-target"], (d) => ({ name: "dep-noext", dep: d === undefined ? "undefined" : d.name }));\n`,
    );
    saveAndLoad(
      "require with .js",
      "req-ext-target",
      plain("req-ext-target"),
      (path) => `${path}.js`,
    );

    // noNativeIterators, inside a loaded module so a parse failure stays here.
    saveAndLoad(
      "generators and Symbol.iterator in a module",
      "iterators",
      [
        "define([], () => {",
        "  const r = {};",
        "  const t = (k, f) => { try { r[k] = f(); } catch (e) { r[k] = 'THROWS: ' + e.name + ': ' + e.message; } };",
        "  function* count() { yield 1; yield 2; }",
        "  const obj = { *items() { yield 'a'; yield 'b'; } };",
        "  t('function* spread', () => [...count()]);",
        "  t('generator method spread', () => [...obj.items()]);",
        "  t('generator next()', () => { const g = count(); return [g.next(), g.next(), g.next()]; });",
        "  t('for...of over a generator', () => { const out = []; for (const v of count()) out.push(v); return out; });",
        "  t('Array.from(generator)', () => Array.from(count()));",
        "  t('typeof Symbol.iterator', () => typeof Symbol.iterator);",
        "  t('custom [Symbol.iterator] spread', () => { const it = { [Symbol.iterator]() { let i = 0; return { next: () => (i < 2 ? { value: i++, done: false } : { value: undefined, done: true }) }; } }; return [...it]; });",
        "  t('typeof [][Symbol.iterator]', () => typeof [][Symbol.iterator]);",
        `  r.engine = ${engineSource};`,
        "  return r;",
        "});",
        "",
      ].join("\n"),
    );

    // Symbol.iterator needs no new syntax, so it also runs in the probe itself.
    t("probe: typeof Symbol.iterator", () => typeof Symbol.iterator);
    t("probe: spread over a custom [Symbol.iterator]", () => {
      const it = {
        [Symbol.iterator]() {
          let i = 0;
          return {
            next: () =>
              i < 2
                ? { done: false, value: i++ }
                : { done: true, value: undefined },
          };
        },
      };
      return [...it];
    });
    return result;
  },
}));
