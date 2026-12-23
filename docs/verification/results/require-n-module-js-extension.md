# A built-in module named with `.js` loads only sometimes, and one of its two names then gives nothing

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-23
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/require-n-module-js-extension.js](../../../verification/probes/require-n-module-js-extension.js)
- **Contradictions settled:** none
- **Issue:** [#323](https://github.com/nemchik/biome-plugin-suitescript/issues/323)

## Test

```js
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
                inDefine[label] =
                    `SAVE THROWS: ${e?.name}: ${clean(e?.message)}`;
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
                const plain = dependencyOf(
                    `define(["${name}"]) (control)`,
                    name,
                );
                inDefine[`${name}: the .js dependency against the control`] =
                    compared(js, plain);
            }
            for (const name of ["N/doesnotexist.js", "N/doesnotexist"]) {
                dependencyOf(
                    `define(["${name}"]) (control, should be refused)`,
                    name,
                );
            }
        } catch (e) {
            inDefine["stopped early"] =
                `THROWS: ${e?.name}: ${clean(e?.message)}`;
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
        result["N/error, with the global require"] = ask(
            require,
            "N/error",
        ).report;

        result["N/doesnotexist (control, should be refused)"] = ask(
            localRequire,
            "N/doesnotexist",
        ).report;
        return result;
    },
}));
```

## Results

```json
{
    "N/crypto/random": {
        "require(\"<name>.js\"), after both": "returned, gave object with 3 members",
        "require(\"<name>.js\"), first": "THROWS: Error: Module name \"N/crypto/random.js\" has not been loaded yet for context: /SuiteScripts/suitescript-verify/restlethost.js",
        "require([\"<name>\"], callback) (control)": "no callback before require returned, gave undefined",
        "require([\"<name>.js\"], callback)": "callback, gave object with 3 members",
        "the .js module against the control": "not comparable: one of them did not load"
    },
    "N/currency": {
        "require(\"<name>.js\"), after both": "returned, gave object with 1 members",
        "require(\"<name>.js\"), first": "THROWS: Error: Module name \"N/currency.js\" has not been loaded yet for context: /SuiteScripts/suitescript-verify/restlethost.js",
        "require([\"<name>\"], callback) (control)": "no callback before require returned, gave undefined",
        "require([\"<name>.js\"], callback)": "callback, gave object with 1 members",
        "the .js module against the control": "not comparable: one of them did not load"
    },
    "N/doesnotexist (control, should be refused)": {
        "require(\"<name>.js\"), after both": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: N/doesnotexist.js",
        "require(\"<name>.js\"), first": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: N/doesnotexist.js",
        "require([\"<name>\"], callback) (control)": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: N/doesnotexist.js",
        "require([\"<name>.js\"], callback)": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: N/doesnotexist.js",
        "the .js module against the control": "not comparable: one of them did not load"
    },
    "N/error, with the global require": {
        "require(\"<name>.js\"), after both": "returned, gave object with 2 members",
        "require(\"<name>.js\"), first": "THROWS: Error: Module name \"N/error\" has not been loaded yet for context: _. Use require([])",
        "require([\"<name>\"], callback) (control)": "callback, gave object with 2 members",
        "require([\"<name>.js\"], callback)": "callback, gave object with 2 members",
        "the .js module against the control": "the same object"
    },
    "N/file": {
        "require(\"<name>.js\"), after both": "THROWS: Error: Module name \"N/file.js\" has not been loaded yet for context: /SuiteScripts/suitescript-verify/restlethost.js",
        "require(\"<name>.js\"), first": "THROWS: Error: Module name \"N/file.js\" has not been loaded yet for context: /SuiteScripts/suitescript-verify/restlethost.js",
        "require([\"<name>\"], callback) (control)": "callback, gave object with 8 members",
        "require([\"<name>.js\"], callback)": "no callback before require returned, gave undefined",
        "the .js module against the control": "not comparable: one of them did not load"
    },
    "N/format": {
        "require(\"<name>.js\"), after both": "THROWS: Error: Module name \"N/format.js\" has not been loaded yet for context: /SuiteScripts/suitescript-verify/restlethost.js",
        "require(\"<name>.js\"), first": "THROWS: Error: Module name \"N/format.js\" has not been loaded yet for context: /SuiteScripts/suitescript-verify/restlethost.js",
        "require([\"<name>\"], callback) (control)": "callback, gave object with 6 members",
        "require([\"<name>.js\"], callback)": "no callback before require returned, gave undefined",
        "the .js module against the control": "not comparable: one of them did not load"
    },
    "N/format.js used: parse of the text 1234.5": "not loaded",
    "N/record": {
        "require(\"<name>.js\"), after both": "THROWS: Error: Module name \"N/record.js\" has not been loaded yet for context: /SuiteScripts/suitescript-verify/restlethost.js",
        "require(\"<name>.js\"), first": "THROWS: Error: Module name \"N/record.js\" has not been loaded yet for context: /SuiteScripts/suitescript-verify/restlethost.js",
        "require([\"<name>\"], callback) (control)": "callback, gave object with 10 members",
        "require([\"<name>.js\"], callback)": "no callback before require returned, gave undefined",
        "the .js module against the control": "not comparable: one of them did not load"
    },
    "N/runtime": {
        "require(\"<name>.js\"), after both": "THROWS: Error: Module name \"N/runtime.js\" has not been loaded yet for context: /SuiteScripts/suitescript-verify/restlethost.js",
        "require(\"<name>.js\"), first": "THROWS: Error: Module name \"N/runtime.js\" has not been loaded yet for context: /SuiteScripts/suitescript-verify/restlethost.js",
        "require([\"<name>\"], callback) (control)": "callback, gave object with 17 members",
        "require([\"<name>.js\"], callback)": "no callback before require returned, gave undefined",
        "the .js module against the control": "not comparable: one of them did not load"
    },
    "N/search": {
        "require(\"<name>.js\"), after both": "THROWS: Error: Module name \"N/search.js\" has not been loaded yet for context: /SuiteScripts/suitescript-verify/restlethost.js",
        "require(\"<name>.js\"), first": "THROWS: Error: Module name \"N/search.js\" has not been loaded yet for context: /SuiteScripts/suitescript-verify/restlethost.js",
        "require([\"<name>\"], callback) (control)": "callback, gave object with 13 members",
        "require([\"<name>.js\"], callback)": "no callback before require returned, gave undefined",
        "the .js module against the control": "not comparable: one of them did not load"
    },
    "N/ui/serverWidget": {
        "require(\"<name>.js\"), after both": "THROWS: Error: Module name \"N/ui/serverWidget.js\" has not been loaded yet for context: /SuiteScripts/suitescript-verify/restlethost.js",
        "require(\"<name>.js\"), first": "THROWS: Error: Module name \"N/ui/serverWidget.js\" has not been loaded yet for context: /SuiteScripts/suitescript-verify/restlethost.js",
        "require([\"<name>\"], callback) (control)": "callback, gave object with 17 members",
        "require([\"<name>.js\"], callback)": "no callback before require returned, gave undefined",
        "the .js module against the control": "not comparable: one of them did not load"
    },
    "N/xml": {
        "require(\"<name>.js\"), after both": "THROWS: Error: Module name \"N/xml.js\" has not been loaded yet for context: /SuiteScripts/suitescript-verify/restlethost.js",
        "require(\"<name>.js\"), first": "THROWS: Error: Module name \"N/xml.js\" has not been loaded yet for context: /SuiteScripts/suitescript-verify/restlethost.js",
        "require([\"<name>\"], callback) (control)": "callback, gave object with 5 members",
        "require([\"<name>.js\"], callback)": "no callback before require returned, gave undefined",
        "the .js module against the control": "not comparable: one of them did not load"
    },
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "in a define list": {
        "N/compress: the .js dependency against the control": "not comparable: one of them did not load",
        "N/file: the .js dependency against the control": "not comparable: one of them did not load",
        "define([\"N/compress\"]) (control)": "the module did not load: no callback before require returned, gave undefined",
        "define([\"N/compress.js\"])": "the module loaded, its dependency is object with 4 members",
        "define([\"N/doesnotexist\"]) (control, should be refused)": "the module did not load: THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: N/doesnotexist.js",
        "define([\"N/doesnotexist.js\"]) (control, should be refused)": "the module did not load: THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: N/doesnotexist.js",
        "define([\"N/file\"]) (control)": "the module loaded, its dependency is object with 8 members",
        "define([\"N/file.js\"])": "the module did not load: no callback before require returned, gave undefined",
        "files deleted": 6,
        "files saved": 6
    }
}
```

Permissions (the level the probe's execution role held of each key it declared, read in the host):

```json
{
    "ADMI_ALLOW_JS_HTML_UPLOAD": "FULL"
}
```

Usage (governance units remaining before and after the run; information only, never part of the expected output):

```json
{
    "RESTlet": {
        "after": 4990,
        "before": 5000
    },
    "RESTlet host": {
        "after": 4660,
        "before": 4960
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

## Explanation

NetSuite knows the `.js` name of a built-in module: `N/doesnotexist.js` threw `MODULE_DOES_NOT_EXIST`, and no `N/<module>.js` that exists did. But with the `require` a module gets from its `define` list, and in a `define` list, only one of the two names worked for each module:

| Module                                                                                                     | `N/x.js`                 | `N/x`                    |
| ---------------------------------------------------------------------------------------------------------- | ------------------------ | ------------------------ |
| `N/currency`, `N/crypto/random` (`require([...])`)                                                         | loaded                   | no callback              |
| `N/compress` (`define` list of a saved library)                                                            | loaded                   | the library did not load |
| `N/file` (`define` list of a saved library)                                                                | the library did not load | loaded                   |
| `N/file`, `N/format`, `N/record`, `N/runtime`, `N/search`, `N/ui/serverWidget`, `N/xml` (`require([...])`) | no callback              | loaded                   |

**"No callback" is silent.** When `require` returned, neither the callback nor the error callback had run, and nothing was thrown. The probe looked only then, so it does not show whether a callback would have come later.

**Which name works seems to depend on which was loaded first (inferred).** The `.js` name was always asked for first. It worked for three modules that nothing had loaded before, as far as the probe can tell, and their plain name then gave nothing. It gave nothing for modules the running script most likely had already under the plain name: the probe itself lists `N/file`, and other probes list most of the rest. `N/xml` is in no probe's list and behaved like the second group, so the explanation is not proven.

**A single name** behaved as in [require-single-name](require-single-name.md): `require("N/x.js")` threw "has not been loaded yet" at first, and worked only after `require(["N/x.js"], callback)` had loaded that name.

**The global `require`** is different, for the one module tried (`N/error`): both names called back with the same object, and its "has not been loaded yet" error names `N/error`, without `.js`.

A custom module is not like this: a file loads by either name ([amd-module-loading](amd-module-loading.md)).

Not tested: an entry script's own `define` list, at upload, at script record creation or when it runs; client scripts; scripts that run as 2.0. No module was asked for by its plain name first and its `.js` name second.

The probe saved six files and deleted all six. There is no `require-n-module-js-extension.expect.json`, since the result can depend on what the running script loaded before.

## Decision

- The advice of [`noModuleExtensions`](../../rules/noModuleExtensions.md), to leave `.js` out, matters more for a built-in module than for a file: the `.js` name can give no callback and no error, and when it does load, the plain name may then not load (inferred). Its comment and page say so. "A convention" describes custom modules only.
- [`noUnknownModules`](../../rules/noUnknownModules.md) and [`noUnknownModuleDependency`](../../rules/noUnknownModuleDependency.md) also report `N/file.js`, as a module that does not exist. That is not what happens: it exists, does not throw `MODULE_DOES_NOT_EXIST`, and `N/compress.js` loaded as a dependency. Decided in #361: neither reports the `.js` name of a module on the known list, and `noModuleExtensions` does, as an `error` with a message of its own. Its fix stays unsafe, because every file of a script has to change the name together.
