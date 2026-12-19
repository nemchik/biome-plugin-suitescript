# Which `define()` shapes load as a library

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-18
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet (entry), custom modules (libraries)
- **Probe:** [verification/probes/library-load-define-shapes.js](../../../verification/probes/library-load-define-shapes.js)
- **Contradictions settled:** none
- **Issue:** [#257](https://github.com/nemchik/biome-plugin-suitescript/issues/257)

`noInvalidDefine` reports the `define()` shapes eslint-plugin-amd calls invalid, `noMultipleDefine` a second `define` call (Oracle: "NetSuite rejects the upload with MULTIPLE_DEFINE_CALLS"), and `noRequireInsteadOfDefine` a top-level `require` with no `define`. Under RequireJS some of these load anyway. The question: which of them make a library unrunnable, so they could go in `minimal`? The same shapes in an entry script are in [unrunnable-entry-scripts](unrunnable-entry-scripts.md).

## Test

```js
/**
 * Which `define()` shapes load as a library (#257, the minimal preset)?
 * noInvalidDefine reports shapes eslint-plugin-amd calls invalid, and
 * noMultipleDefine a second `define`; under RequireJS some of them load anyway
 * (extra arguments ignored, a non-function factory becomes the module's
 * value). Each case is a 2.1 library written into the scratch folder and
 * loaded with `require` inside a try/catch, as in amd-module-loading, so a
 * failure stays in its own case. A library with a top-level `require` call
 * and no `define` is here too (noRequireInsteadOfDefine). `@writes` because it
 * saves files with `N/file`; Allow JS / HTML Uploads is needed for a `.js`
 * save (automation.md, lesson 11).
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @permission ADMI_ALLOW_JS_HTML_UPLOAD FULL
 * @timeout 45
 * @rule noInvalidDefine
 * @rule noMultipleDefine
 * @rule noRequireInsteadOfDefine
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
        const header = "/**\n * @NApiVersion 2.1\n */\n";
        /** Saves `<prefix><name>.js` in the scratch folder; returns its module path without `.js`. */
        const save = (name, code) => {
            const id = file
                .create({
                    contents: header + code,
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
                    outcome =
                        m === undefined
                            ? "callback: undefined"
                            : { callback: m, type: typeof m };
                }, (e) => {
                    outcome = `ERRBACK: ${e?.name}: ${e?.message}`;
                });
            } catch (e) {
                outcome = `THROWS: ${e.name}: ${e.message}`;
            }
            return outcome;
        };
        /** Saves a library and loads it, reporting a failed save on its own. */
        const saveAndLoad = (key, name, code) => {
            let path;
            try {
                path = save(name, code);
            } catch (e) {
                result[key] = `SAVE THROWS: ${e.name}: ${e.message}`;
                return;
            }
            result[key] = load(path);
        };

        saveAndLoad(
            "control: define([], factory)",
            "control",
            'define([], () => ({ name: "control" }));\n',
        );
        saveAndLoad(
            "control: define(object)",
            "object",
            'define({ name: "object" });\n',
        );
        saveAndLoad("define()", "empty", "define();\n");
        saveAndLoad("define(1)", "number", "define(1);\n");
        saveAndLoad("define(string)", "string", 'define("text");\n');
        saveAndLoad("define(null)", "null", "define(null);\n");
        saveAndLoad(
            "define(deps) with no factory",
            "deps-only",
            'define(["N/runtime"]);\n',
        );
        saveAndLoad(
            "define(deps, string)",
            "deps-string",
            'define(["N/runtime"], "text");\n',
        );
        saveAndLoad(
            "define(1, deps, factory)",
            "number-name",
            'define(1, [], () => ({ name: "number-name" }));\n',
        );
        saveAndLoad(
            "define(string, string, factory)",
            "string-deps",
            'define("x", "y", () => ({ name: "string-deps" }));\n',
        );
        saveAndLoad(
            "define(deps, factory, extra, extra)",
            "extra-args",
            'define([], () => ({ name: "extra-args" }), 1, 2);\n',
        );
        saveAndLoad(
            "two define calls",
            "two-defines",
            'define([], () => ({ name: "first" }));\ndefine([], () => ({ name: "second" }));\n',
        );
        saveAndLoad(
            "top-level require and no define",
            "require-only",
            'require(["N/runtime"], (runtime) => typeof runtime);\n',
        );
        return result;
    },
}));
```

## Results

```json
{
    "control: define([], factory)": {
        "callback": {
            "name": "control"
        },
        "type": "object"
    },
    "control: define(object)": {
        "callback": {
            "name": "object"
        },
        "type": "object"
    },
    "define()": "callback: undefined",
    "define(1)": {
        "callback": 1,
        "type": "number"
    },
    "define(1, deps, factory)": {
        "callback": 1,
        "type": "number"
    },
    "define(deps) with no factory": "callback: undefined",
    "define(deps, factory, extra, extra)": {
        "callback": {
            "name": "extra-args"
        },
        "type": "object"
    },
    "define(deps, string)": {
        "callback": "text",
        "type": "string"
    },
    "define(null)": {
        "callback": null,
        "type": "object"
    },
    "define(string)": "callback: undefined",
    "define(string, string, factory)": "callback: undefined",
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "top-level require and no define": "callback: undefined",
    "two define calls": {
        "callback": {
            "name": "first"
        },
        "type": "object"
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
        "after": 4570,
        "before": 4960
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

## Explanation

Every shape saved and loaded without throwing. A shape with no factory gives the module the value it was given (`1`, `"text"`, `null`), or `undefined` when there is no value at all or the first argument is a string (RequireJS reads it as a module name). Extra arguments are ignored, and with two `define` calls the first one wins. A library with only a top-level `require` loads as `undefined`.

So none of these shapes is unrunnable in a library: the file loads, and any failure comes later, when a caller uses a value it did not expect. Oracle's claim that a second `define` is rejected on upload does not hold either: `N/file` saved it here, and the File Cabinet and SDF accepted it in an entry script ([unrunnable-entry-scripts](unrunnable-entry-scripts.md)).

## Decision

`noInvalidDefine` and `noMultipleDefine` stay out of `minimal`. `noMultipleDefine` stays `error` in `recommended`: the file runs, but NetSuite ignores what the second `define` returns, which ADR 0013 counts as silently doing nothing; its source comment no longer says the upload fails. `noRequireInsteadOfDefine` keeps libraries in `recommended`; its entry-script part, which is unrunnable, moves to `requireDefineInScript` in `minimal`. The expected output is in `library-load-define-shapes.expect.json`.
