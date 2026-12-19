# Governed calls at a lazily loaded library's module scope

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-18
- **Method:** deployed RESTlet (the suitescript-verify runner, through the RESTlet host), once per `case`
- **Script type:** RESTlet (entry), custom modules (libraries)
- **Probe:** [verification/probes/module-scope-calls-lazy-library.js](../../../verification/probes/module-scope-calls-lazy-library.js)
- **Contradictions settled:** C-011 (extended to libraries)
- **Issue:** [#257](https://github.com/nemchik/biome-plugin-suitescript/issues/257)

[module-scope-record-calls](module-scope-record-calls.md) showed `record.create` and `record.load` at module scope stopping a script that loads the file as a `define` dependency, and [unrunnable-entry-scripts](unrunnable-entry-scripts.md) shows NetSuite refusing the script record of an entry script with such a call, or with a library that has one as a dependency. The question: does the same call fail in a library that an entry point loads later, with `require` inside the entry point? If it does, a `noModuleScopeApiCalls` report on any library means an unrunnable file.

## Test

```js
/**
 * Does a governed `N/` call in a library's module scope fail when the library
 * is loaded inside an entry point, not while the entry script loads (#257, the
 * minimal preset)? module-scope-record-calls showed `record.create` and
 * `record.load` stopping a RESTlet that lists such a library as a `define`
 * dependency, and module-scope-search-call a catchable throw from `getRange`.
 * Here the call is the uncaught top-level code of a 2.1 library written into
 * the scratch folder and loaded with `require` inside `run()`, in a try/catch,
 * so it runs with the entry point's governance. A `noModuleScopeApiCalls`
 * report on a library is only "unrunnable" if this fails too.
 *
 * One case per run (`--param case=<name>`), so a failure the try/catch cannot
 * capture loses only its own case. The calls use the scratch record type,
 * which a writing probe holds at FULL; the `load` case first saves a scratch
 * record named with the run's prefix (the host deletes it) and loads that id.
 * `@writes` because it saves files with `N/file` and a record; Allow JS / HTML
 * Uploads is needed for a `.js` save (automation.md, lesson 11).
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @permission ADMI_ALLOW_JS_HTML_UPLOAD FULL
 * @param case ^(control|create|load|search)$
 * @timeout 45
 * @rule noModuleScopeApiCalls
 * @contradiction C-011
 */
define(["N/file", "N/record", "require"], (file, record, require) => ({
    run({ case: which }, { scratch }) {
        const result = { case: which };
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
        const type = JSON.stringify(scratch.recordType);
        const code = {
            control: () =>
                'define(["N/record"], (record) => ({ name: "control", create: typeof record.create }));\n',
            create: () =>
                `define(["N/record"], (record) => { const r = record.create({ type: ${type} }); return { name: "create", created: typeof r }; });\n`,
            load: () => {
                const target = record.create({ type: scratch.recordType });
                target.setValue({
                    fieldId: "name",
                    value: `${scratch.prefix}target`,
                });
                const id = Number(target.save());
                return `define(["N/record"], (record) => { const r = record.load({ type: ${type}, id: ${id} }); return { name: "load", loaded: typeof r }; });\n`;
            },
            search: () =>
                `define(["N/search"], (search) => { const rows = search.create({ type: ${type}, columns: ["internalid"] }).run().getRange({ start: 0, end: 1 }); return { name: "search", rows: rows.length }; });\n`,
        };

        let path;
        try {
            path = save(which, code[which]());
        } catch (e) {
            result.outcome = `SETUP THROWS: ${e.name}: ${e.message}`;
            return result;
        }
        result.outcome = "callback not called before require returned";
        try {
            require([path], (m) => {
                result.outcome =
                    m === undefined ? "callback: undefined" : { callback: m };
            }, (e) => {
                result.outcome = `ERRBACK: ${e?.name}: ${e?.message}`;
            });
        } catch (e) {
            result.outcome = `THROWS: ${e.name}: ${e.message}`;
        }
        return result;
    },
}));
```

## Results

`--param case=control`:

```json
{
    "case": "control",
    "outcome": {
        "callback": {
            "create": "function",
            "name": "control"
        }
    }
}
```

`--param case=create`:

```json
{
    "case": "create",
    "outcome": {
        "callback": {
            "created": "object",
            "name": "create"
        }
    }
}
```

`--param case=load`:

```json
{
    "case": "load",
    "outcome": {
        "callback": {
            "loaded": "object",
            "name": "load"
        }
    }
}
```

`--param case=search`:

```json
{
    "case": "search",
    "outcome": {
        "callback": {
            "name": "search",
            "rows": 0
        }
    }
}
```

Permissions (the level the probe's execution role held of each key it declared, read in the host): `ADMI_ALLOW_JS_HTML_UPLOAD` `FULL` in every run.

Usage (governance units remaining in the RESTlet host before and after the run; information only, never part of the expected output; the RESTlet itself used 10 of 5,000 and the Suitelet slot 10 of 1,000 in every run):

- `control`: RESTlet host 4960 to 4930
- `create`: RESTlet host 4960 to 4928
- `load`: RESTlet host 4960 to 4922
- `search`: RESTlet host 4960 to 4920

## Explanation

All three calls succeeded: `record.create` returned a record, `record.load` loaded the scratch record and `getRange` returned an empty page. A library loaded with `require` inside an entry point runs its module scope with the entry point's governance, so a governed call there works, at the cost of the units it uses each time the library is first loaded.

So a governed call at module scope is unrunnable only when the file's module scope runs while NetSuite loads the entry script or creates its script record: in the entry script itself, or in a library that the entry script (or one of its dependencies) lists in `define`. Which libraries a project loads lazily cannot be seen from one file.

The probe has no expected output: one file cannot hold the expectation of four runs, and `run` compares one.

## Decision

`noApiCallInDefine` (`minimal`) first reported a governed call at module scope only in a server script that declares `@NScriptType`. It now reports libraries too: lazy loading of a custom library is rare, and a library listed as a `define` dependency makes the call fail with the script ([unrunnable-entry-scripts](unrunnable-entry-scripts.md); maintainer decision, [ADR 0016](../../adr/0016-minimal-reports-only-verified-unrunnable-files.md)). A project that loads a library lazily suppresses the report in that file.
