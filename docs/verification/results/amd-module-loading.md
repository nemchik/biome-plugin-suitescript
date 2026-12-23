# AMD module loading: named `define`, `.js` dependency paths, generators and `Symbol.iterator`

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** deployed RESTlet (the suitescript-verify runner, its RESTlet host under the probe's execution role), plus hand checks by an agent with the maintainer's authorization: SuiteCloud `project:deploy` of a script object per entry script (script record creation) and a browser request to the deployed Suitelet (runtime)
- **Script type:** RESTlet (probe); Suitelet (hand checks)
- **Probe:** [verification/probes/amd-module-loading.js](../../../verification/probes/amd-module-loading.js)
- **Contradictions settled:** none (no source contradicts another on these rules; the SAFE guide's iterator claim is tested directly)
- **Issue:** [#235](https://github.com/nemchik/biome-plugin-suitescript/issues/235) (spec [#192](https://github.com/nemchik/biome-plugin-suitescript/issues/192); probe run in [#228](https://github.com/nemchik/biome-plugin-suitescript/issues/228))

The account ran with "Execute SuiteScript 2.x Server Scripts as" set to 2.0 and "Execute SuiteScript 2.0 Server Scripts as 2.1" unchecked. Every module here is tagged `@NApiVersion 2.1`, and each engine report says 2.1 (GraalJS: `Promise`, no `toSource`).

## Test

### Probe

The probe writes each case as a small 2.1 module into the runner's scratch folder and loads it with `require` inside a `try`/`catch`, so a module that failed to parse could not take the host down. Its first run failed on every file save (`INSUFFICIENT_PERMISSION`, "Allow JS / HTML Uploads"); the result below is the rerun after the probe declared `ADMI_ALLOW_JS_HTML_UPLOAD`.

```js
/**
 * Do three `error` rules describe code that fails on the server?
 * - noAmdName: a named `define` (eslint-plugin-amd's `no-name`).
 * - noModuleExtensions: `.js` in a dependency name (`no-module-extensions`).
 * - noNativeIterators: the SAFE guide says generators and `Symbol.iterator`
 *   "fail in GraalJS".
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
 * @rule noNativeIterators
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
                    outcome =
                        m === undefined
                            ? "callback: undefined"
                            : { callback: m };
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
```

### Hand check: a named `define` in an entry script

A hand check, not a runner probe. The file was uploaded with `project:deploy` together with a `<suitelet>` script object that points at it.

```js
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define("probe_named_define_sl", [], () => ({
    onRequest({ response }) {
        response.write("named define entry ran");
    },
}));
```

### Hand check: a `.js` dependency in an entry script

A hand check, not a runner probe. Both files were uploaded with `project:deploy` together with a `<suitelet>` script object and a deployment (status Testing) for the Suitelet, which was then opened in a browser.

```js
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["./probe_ext_lib.js"], (lib) => ({
    onRequest({ response }) {
        response.write(
            "dependency: " + (lib === undefined ? "undefined" : lib.name),
        );
    },
}));

/**
 * @NApiVersion 2.1
 */
define([], () => ({ name: "lib loaded" }));
```

## Results

### Probe

```json
{
    "permissions": {
        "ADMI_ALLOW_JS_HTML_UPLOAD": "FULL"
    },
    "probe": "amd-module-loading",
    "result": {
        "anonymous define (control)": {
            "callback": {
                "engine": {
                    "graal": "undefined",
                    "guess": "2.1",
                    "promise": "function",
                    "toSource": "undefined"
                },
                "name": "anon"
            }
        },
        "define dependency with .js": {
            "callback": {
                "dep": "ext-target",
                "name": "dep-ext"
            }
        },
        "define dependency without .js (control)": {
            "callback": {
                "dep": "noext-target",
                "name": "dep-noext"
            }
        },
        "engine": {
            "graal": "undefined",
            "guess": "2.1",
            "promise": "function",
            "toSource": "undefined"
        },
        "extension target (control)": {
            "callback": {
                "engine": {
                    "graal": "undefined",
                    "guess": "2.1",
                    "promise": "function",
                    "toSource": "undefined"
                },
                "name": "ext-target"
            }
        },
        "generators and Symbol.iterator in a module": {
            "callback": {
                "Array.from(generator)": [1, 2],
                "custom [Symbol.iterator] spread": [0, 1],
                "engine": {
                    "graal": "undefined",
                    "guess": "2.1",
                    "promise": "function",
                    "toSource": "undefined"
                },
                "for...of over a generator": [1, 2],
                "function* spread": [1, 2],
                "generator method spread": ["a", "b"],
                "generator next()": [
                    {
                        "done": false,
                        "value": 1
                    },
                    {
                        "done": false,
                        "value": 2
                    },
                    {
                        "done": true
                    }
                ],
                "typeof Symbol.iterator": "symbol",
                "typeof [][Symbol.iterator]": "function"
            }
        },
        "named define, name equal to its own path": {
            "callback": {
                "name": "named-as-path"
            }
        },
        "named define, name unrelated to the path": "callback: undefined",
        "no-extension target (control)": {
            "callback": {
                "engine": {
                    "graal": "undefined",
                    "guess": "2.1",
                    "promise": "function",
                    "toSource": "undefined"
                },
                "name": "noext-target"
            }
        },
        "probe: spread over a custom [Symbol.iterator]": [0, 1],
        "probe: typeof Symbol.iterator": "symbol",
        "require by the define name after loading it": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: /ssv_probe_named_module.js",
        "require with .js": {
            "callback": {
                "engine": {
                    "graal": "undefined",
                    "guess": "2.1",
                    "promise": "function",
                    "toSource": "undefined"
                },
                "name": "req-ext-target"
            }
        }
    },
    "scriptType": "RESTlet",
    "version": "2026.2"
}
```

### Hand checks

- File upload (`project:deploy`): both entry scripts and the library were accepted. The CLI notes that deployment is always validated on the server.
- Script record for the named-`define` Suitelet: **rejected** at custom object creation, after validation passed: `SuiteScript 2.1 entry point scripts must implement one script type function.`
- Script record for the `.js`-dependency Suitelet: created.
- Opening the `.js`-dependency Suitelet: the response was `dependency: lib loaded`.

## Explanation

- **Named `define` (`noAmdName`).** A named `define` breaks in both places it can appear. In an entry script, NetSuite cannot create the script record: it finds no script type function. In a library, a name that differs from the file's path makes the module load as `undefined`: `require` of the file calls its callback with `undefined` and raises no error. The name does not register a module id either: `require` by that name throws `MODULE_DOES_NOT_EXIST`. The one name that works is the file's own path, which is what NetSuite assigns anyway.
- **`.js` in a dependency path (`noModuleExtensions`).** It works. A `define` dependency with `.js` loads the same module as the path without it, `require` with `.js` loads too, and an entry script with a `.js` dependency uploads, becomes a script record and runs. The eslint-plugin-amd and btonasse rules treat it as a convention, which is what it is on NetSuite.
- **Generators and `Symbol.iterator` (`noNativeIterators`).** They work on the server. `function*`, generator methods, `next()`, `for...of` over a generator, `Array.from` of a generator, a custom `[Symbol.iterator]` and the array iterator all behave as in any ES2015+ engine, both in the probe itself and in a module it loads. The SAFE guide's pitfall 108 says they pass Jest "but fail in GraalJS"; on 2026.2 that claim is false.

## Decision

Levels per [ADR 0013](../../adr/0013-rule-severity-means-it-breaks-or-it-should-not-be-done.md):

- `noAmdName` stays `error` and in `recommended`, now verified: the code fails to deploy (entry script) or silently loads `undefined` (library). The name-equals-path case works but is pointless, and the rule's fix removes the name without changing the module.
- `noModuleExtensions` moves to `warn`: the code works. Its sources are Tier 4 conventions, so it moves from `recommended` to `all` ([Severity and presets](../../rule-priority.md#severity-and-presets)). Later (2.0, #315): back to `recommended`, still `warn`, because Oracle's [Custom Module Dependency Paths](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4430268304.html) page says "Don't use file extensions in the path." Later (2.0, #317): a `require` with a single name works only under the name the module was loaded with ([require-single-name](require-single-name.md)), so the rule's fix is no longer a safe one. Later (#361): `error` for the `.js` name of a built-in module, which this page did not test ([require-n-module-js-extension](require-n-module-js-extension.md)).
- `noNativeIterators` is dropped. The SAFE guide's advice ("use standard array methods instead") gives one reason, that generators and `Symbol.iterator` fail in GraalJS, and this verification proves it false. A recommendation that rests on a false premise is dropped ([Verified facts](../../rule-priority.md#verified-facts)), so the maintainer removed the rule rather than keep it at `warn`. The probe keeps its iterator cases as the evidence.

The source comments of `noAmdName` and `noModuleExtensions` cite this page.
