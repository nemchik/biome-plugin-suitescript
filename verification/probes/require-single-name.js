/**
 * Does `require("<path>.js")` with a single name load the same module as
 * `require("<path>")`? `noModuleExtensions` reports the form and its fix drops
 * the `.js`; amd-module-loading settled `require(["<path>.js"], callback)` and
 * `define` dependencies only. In RequireJS the single-name form returns a module
 * that is already loaded and throws for one that is not, so each order is a case
 * with a module file of its own: `.js` first (cold), the plain path first (cold),
 * and each after the module was loaded with a callback or as a dependency.
 *
 * Each module carries a value made when its factory runs, so two names give the
 * same instance only when the objects are equal; `factory runs` counts how often
 * the file was evaluated. Controls: a missing module by both names. A written
 * parent module requires by a relative path, as real code does inside a function.
 * Every call is in its own try/catch and a refusal is reported as `THROWS`.
 *
 * `@writes` because it saves files with `N/file` in the scratch folder; the host
 * deletes them after the run. A `.js` save needs Allow JS / HTML Uploads.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @permission ADMI_ALLOW_JS_HTML_UPLOAD FULL
 * @timeout 45
 * @rule noModuleExtensions
 */
define(["N/file", "require"], (file, require) => ({
  run(_params, { scratch }) {
    const result = {};
    const clean = (text) => String(text).split(scratch.prefix).join("<prefix>");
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

    /** Saves a 2.1 module in the scratch folder; returns its path without `.js`. */
    const save = (name, code) => {
      const id = file
        .create({
          contents: `/**\n * @NApiVersion 2.1\n */\n${code}`,
          fileType: file.Type.JAVASCRIPT,
          folder: scratch.folderId,
          name: `${scratch.prefix}${name}.js`,
        })
        .save();
      const path = file.load({ id }).path;
      return `/${path.replace(/^\//, "").replace(/\.js$/, "")}`;
    };
    // Counted on the global object, since a module loaded twice has two scopes.
    const RUNS = "ssvRequireSingleNameRuns";
    globalThis[RUNS] = {};
    const target = (name) =>
      save(
        name,
        `define([], () => { const runs = globalThis.${RUNS}; if (runs) runs["${name}"] = (runs["${name}"] || 0) + 1; return { name: "${name}" }; });\n`,
      );

    /** Requires each name in turn and says what each gave and whether they are one instance. */
    const compare = (name, steps) => {
      const loaded = [];
      const calls = {};
      for (const [label, load] of steps) {
        try {
          const value = load();
          loaded.push(value);
          calls[label] =
            value === undefined
              ? "undefined"
              : value?.name === name
                ? "the module"
                : `something else: ${typeof value}`;
        } catch (e) {
          calls[label] = `THROWS: ${e?.name}: ${clean(e?.message)}`;
        }
      }
      return {
        calls,
        "factory runs": globalThis[RUNS][name] ?? "not counted",
        "same instance":
          loaded.length < steps.length || loaded.includes(undefined)
            ? "not comparable: a call gave no module"
            : loaded.every((value) => value === loaded[0]),
      };
    };
    const withCallback = (id) => {
      let value;
      require([id], (m) => {
        value = m;
      });
      return value;
    };

    t("cold: with .js, then without", () => {
      const path = target("js-first");
      return compare("js-first", [
        ["require(path.js)", () => require(`${path}.js`)],
        ["require(path)", () => require(path)],
        ["require(path.js) again", () => require(`${path}.js`)],
      ]);
    });
    t("cold: without .js, then with", () => {
      const path = target("plain-first");
      return compare("plain-first", [
        ["require(path)", () => require(path)],
        ["require(path.js)", () => require(`${path}.js`)],
      ]);
    });
    t("after require([path], callback)", () => {
      const path = target("callback-first");
      return compare("callback-first", [
        ["require([path], callback)", () => withCallback(path)],
        ["require(path.js)", () => require(`${path}.js`)],
        ["require(path)", () => require(path)],
      ]);
    });
    t("after require([path.js], callback)", () => {
      const path = target("callback-js-first");
      return compare("callback-js-first", [
        ["require([path.js], callback)", () => withCallback(`${path}.js`)],
        ["require(path)", () => require(path)],
        ["require(path.js)", () => require(`${path}.js`)],
      ]);
    });
    t("inside a module: relative names, after a plain dependency", () => {
      target("dependency");
      const own = `./${scratch.prefix}dependency`;
      const parent = save(
        "parent",
        `define(["require", "${own}"], (require, dep) => ({ dep, plain: () => require("${own}"), withJs: () => require("${own}.js") }));\n`,
      );
      const loaded = withCallback(parent);
      if (!loaded) return "the parent module loaded as undefined";
      return compare("dependency", [
        ["define dependency", () => loaded.dep],
        ["require(./name.js)", () => loaded.withJs()],
        ["require(./name)", () => loaded.plain()],
      ]);
    });
    t("inside a module: relative names, cold", () => {
      target("relative-cold");
      const own = `./${scratch.prefix}relative-cold`;
      const parent = save(
        "parent-cold",
        `define(["require"], (require) => ({ plain: () => require("${own}"), withJs: () => require("${own}.js") }));\n`,
      );
      const loaded = withCallback(parent);
      if (!loaded) return "the parent module loaded as undefined";
      return compare("relative-cold", [
        ["require(./name.js)", () => loaded.withJs()],
        ["require(./name)", () => loaded.plain()],
      ]);
    });
    t("missing module, both names (control)", () =>
      compare("missing", [
        ["with .js", () => require(`/SuiteScripts/${scratch.prefix}none.js`)],
        ["without .js", () => require(`/SuiteScripts/${scratch.prefix}none`)],
      ]),
    );
    delete globalThis[RUNS];
    return result;
  },
}));
