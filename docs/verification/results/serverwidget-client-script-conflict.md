# Not settled: whether `clientScriptFileId` and `clientScriptModulePath` conflict

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-23
- **Method:** deployed Suitelet (the suitescript-verify Suitelet host, called by the runner)
- **Script type:** Suitelet
- **Probe:** [verification/probes/serverwidget-client-script-conflict.js](../../../verification/probes/serverwidget-client-script-conflict.js)
- **Contradictions settled:** none
- **Issue:** [#323](https://github.com/nemchik/biome-plugin-suitescript/issues/323), [#347](https://github.com/nemchik/biome-plugin-suitescript/issues/347)

## Test

```js
/**
 * Does setting both `clientScriptFileId` and `clientScriptModulePath` on a form
 * throw `PROPERTY_VALUE_CONFLICT`, in either order (#323)? Oracle's pages for
 * both properties say so, and `noConflictingClientScriptProps` reports the pair
 * as an error, but no test has shown it.
 *
 * Each case is a new form, so nothing carries over. The controls set each
 * property alone, and one property twice, to tell a conflict between the two
 * from a refusal of the value itself or of any second assignment. After each
 * case both properties are read back, to show which one is left when nothing
 * throws. An assistant and a list, for which the type definitions name the same
 * error, get one pair each.
 *
 * Nothing is saved: a file id is needed, not a new file. Three ids are tried, in
 * case NetSuite checks the id when it is set: a made-up one, the file of the
 * Suitelet that runs this probe, and the file of one 2.x client script the
 * account already has. The paths are a made-up one and this probe's own. The page
 * is never written, so no client script runs. No id or
 * file name is returned.
 *
 * `ADMI_CUSTOMSCRIPT` (SuiteScript) VIEW is for reading those two scripts' file
 * ids; log-blank-title declares the same set, so there is no new execution role.
 *
 * @NApiVersion 2.1
 * @scriptType Suitelet
 * @permission ADMI_CUSTOMSCRIPT VIEW
 * @rule noConflictingClientScriptProps
 */
define(["N/query", "N/runtime", "N/ui/serverWidget"], (query, runtime, ui) => ({
    run() {
        const result = {};
        // A message may name the account's client script: no file name, no id.
        const clean = (text) =>
            String(text)
                .replace(/[^\s'"]*\.js\b/g, "<file>")
                .replace(/\/?SuiteScripts[^'"]*/g, "<path>")
                .replace(/\d{3,}/g, "<N>")
                .slice(0, 300);
        const failure = (e) => `THROWS: ${e?.name}: ${clean(e?.message)}`;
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

        const FILE = "clientScriptFileId";
        const PATH = "clientScriptModulePath";
        const ids = { "made-up id": 999999999 };
        const findId = (name, sql, params) => {
            try {
                const id = query
                    .runSuiteQL({ params, query: sql })
                    .asMappedResults()[0]?.scriptfile;
                if (id) ids[name] = Number(id);
                result[`${name} found`] = Boolean(id);
            } catch (e) {
                result[`${name} found`] = failure(e);
            }
        };
        findId(
            "own Suitelet's file",
            "SELECT scriptfile FROM script WHERE LOWER(scriptid) = ?",
            [String(runtime.getCurrentScript().id).toLowerCase()],
        );
        findId(
            "a client script's file",
            "SELECT scriptfile FROM script WHERE UPPER(scripttype) LIKE ? AND apiversion LIKE '2%' AND ROWNUM <= 1",
            ["CLIENT%"],
        );
        const paths = {
            "made-up path": "./ssv_no_such_client_script.js",
            "own path": "./probes/serverwidget-client-script-conflict.js",
        };

        /** A property's value as a label: ours, unset or another, never an id. */
        const label = (value, sets) => {
            if (value === null || value === undefined || value === "") {
                return value === "" ? "an empty string" : String(value);
            }
            return sets.some(([, set]) => String(set) === String(value))
                ? "the value set"
                : `another value, a ${typeof value}`;
        };
        /** Sets the properties in order on a new page object and says how each went. */
        const attempt = (key, create, sets) => {
            const out = {};
            result[key] = out;
            let page;
            try {
                page = create();
            } catch (e) {
                out.create = failure(e);
                return;
            }
            for (const [index, [property, value]] of sets.entries()) {
                const name = `${index + 1}. set ${property}`;
                try {
                    page[property] = value;
                    out[name] = "accepted";
                } catch (e) {
                    out[name] = failure(e);
                }
            }
            for (const property of [FILE, PATH]) {
                try {
                    out[`${property} after`] = label(
                        page[property],
                        sets.filter(([given]) => given === property),
                    );
                } catch (e) {
                    out[`${property} after`] = failure(e);
                }
            }
        };

        const form = () => ui.createForm({ title: "probe" });
        attempt("Form: nothing set (control)", form, []);
        for (const [idName, id] of Object.entries(ids)) {
            attempt(`Form: ${idName} alone (control)`, form, [[FILE, id]]);
        }
        for (const [pathName, path] of Object.entries(paths)) {
            attempt(`Form: ${pathName} alone (control)`, form, [[PATH, path]]);
        }
        const [lastName, lastId] = Object.entries(ids).slice(-1)[0];
        result["file id in the cases that name none"] = lastName;
        const ownPath = paths["own path"];
        attempt("Form: file id twice (control)", form, [
            [FILE, lastId],
            [FILE, lastId],
        ]);
        attempt("Form: path twice (control)", form, [
            [PATH, ownPath],
            [PATH, ownPath],
        ]);
        const pair = (kind, create, [idName, id], [pathName, path]) => {
            attempt(`${kind}: ${idName}, then ${pathName}`, create, [
                [FILE, id],
                [PATH, path],
            ]);
            attempt(`${kind}: ${pathName}, then ${idName}`, create, [
                [PATH, path],
                [FILE, id],
            ]);
        };
        for (const id of Object.entries(ids)) {
            for (const path of Object.entries(paths))
                pair("Form", form, id, path);
        }
        const others = {
            Assistant: () => ui.createAssistant({ title: "probe" }),
            List: () => ui.createList({ title: "probe" }),
        };
        for (const [kind, create] of Object.entries(others)) {
            attempt(`${kind}: file id alone (control)`, create, [
                [FILE, lastId],
            ]);
            attempt(`${kind}: own path alone (control)`, create, [
                [PATH, ownPath],
            ]);
            pair(kind, create, ["file id", lastId], ["own path", ownPath]);
        }
        return result;
    },
}));
```

## Results

```json
{
    "Assistant: file id alone (control)": {
        "1. set clientScriptFileId": "THROWS: INSUFFICIENT_PERMISSION: Permission Violation: You need  the 'Lists -> Documents and Files' permission to access this page. Please contact your account administrator.",
        "clientScriptFileId after": "undefined",
        "clientScriptModulePath after": "undefined"
    },
    "Assistant: file id, then own path": {
        "1. set clientScriptFileId": "THROWS: INSUFFICIENT_PERMISSION: Permission Violation: You need  the 'Lists -> Documents and Files' permission to access this page. Please contact your account administrator.",
        "2. set clientScriptModulePath": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: <file>",
        "clientScriptFileId after": "undefined",
        "clientScriptModulePath after": "undefined"
    },
    "Assistant: own path alone (control)": {
        "1. set clientScriptModulePath": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: <file>",
        "clientScriptFileId after": "undefined",
        "clientScriptModulePath after": "undefined"
    },
    "Assistant: own path, then file id": {
        "1. set clientScriptModulePath": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: <file>",
        "2. set clientScriptFileId": "THROWS: INSUFFICIENT_PERMISSION: Permission Violation: You need  the 'Lists -> Documents and Files' permission to access this page. Please contact your account administrator.",
        "clientScriptFileId after": "undefined",
        "clientScriptModulePath after": "undefined"
    },
    "Form: a client script's file alone (control)": {
        "1. set clientScriptFileId": "THROWS: INSUFFICIENT_PERMISSION: Permission Violation: You need  the 'Lists -> Documents and Files' permission to access this page. Please contact your account administrator.",
        "clientScriptFileId after": "undefined",
        "clientScriptModulePath after": "undefined"
    },
    "Form: a client script's file, then made-up path": {
        "1. set clientScriptFileId": "THROWS: INSUFFICIENT_PERMISSION: Permission Violation: You need  the 'Lists -> Documents and Files' permission to access this page. Please contact your account administrator.",
        "2. set clientScriptModulePath": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: <file>",
        "clientScriptFileId after": "undefined",
        "clientScriptModulePath after": "undefined"
    },
    "Form: a client script's file, then own path": {
        "1. set clientScriptFileId": "THROWS: INSUFFICIENT_PERMISSION: Permission Violation: You need  the 'Lists -> Documents and Files' permission to access this page. Please contact your account administrator.",
        "2. set clientScriptModulePath": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: <file>",
        "clientScriptFileId after": "undefined",
        "clientScriptModulePath after": "undefined"
    },
    "Form: file id twice (control)": {
        "1. set clientScriptFileId": "THROWS: INSUFFICIENT_PERMISSION: Permission Violation: You need  the 'Lists -> Documents and Files' permission to access this page. Please contact your account administrator.",
        "2. set clientScriptFileId": "THROWS: INSUFFICIENT_PERMISSION: Permission Violation: You need  the 'Lists -> Documents and Files' permission to access this page. Please contact your account administrator.",
        "clientScriptFileId after": "undefined",
        "clientScriptModulePath after": "undefined"
    },
    "Form: made-up id alone (control)": {
        "1. set clientScriptFileId": "THROWS: INSUFFICIENT_PERMISSION: Permission Violation: You need  the 'Lists -> Documents and Files' permission to access this page. Please contact your account administrator.",
        "clientScriptFileId after": "undefined",
        "clientScriptModulePath after": "undefined"
    },
    "Form: made-up id, then made-up path": {
        "1. set clientScriptFileId": "THROWS: INSUFFICIENT_PERMISSION: Permission Violation: You need  the 'Lists -> Documents and Files' permission to access this page. Please contact your account administrator.",
        "2. set clientScriptModulePath": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: <file>",
        "clientScriptFileId after": "undefined",
        "clientScriptModulePath after": "undefined"
    },
    "Form: made-up id, then own path": {
        "1. set clientScriptFileId": "THROWS: INSUFFICIENT_PERMISSION: Permission Violation: You need  the 'Lists -> Documents and Files' permission to access this page. Please contact your account administrator.",
        "2. set clientScriptModulePath": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: <file>",
        "clientScriptFileId after": "undefined",
        "clientScriptModulePath after": "undefined"
    },
    "Form: made-up path alone (control)": {
        "1. set clientScriptModulePath": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: <file>",
        "clientScriptFileId after": "undefined",
        "clientScriptModulePath after": "undefined"
    },
    "Form: made-up path, then a client script's file": {
        "1. set clientScriptModulePath": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: <file>",
        "2. set clientScriptFileId": "THROWS: INSUFFICIENT_PERMISSION: Permission Violation: You need  the 'Lists -> Documents and Files' permission to access this page. Please contact your account administrator.",
        "clientScriptFileId after": "undefined",
        "clientScriptModulePath after": "undefined"
    },
    "Form: made-up path, then made-up id": {
        "1. set clientScriptModulePath": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: <file>",
        "2. set clientScriptFileId": "THROWS: INSUFFICIENT_PERMISSION: Permission Violation: You need  the 'Lists -> Documents and Files' permission to access this page. Please contact your account administrator.",
        "clientScriptFileId after": "undefined",
        "clientScriptModulePath after": "undefined"
    },
    "Form: made-up path, then own Suitelet's file": {
        "1. set clientScriptModulePath": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: <file>",
        "2. set clientScriptFileId": "THROWS: INSUFFICIENT_PERMISSION: Permission Violation: You need  the 'Lists -> Documents and Files' permission to access this page. Please contact your account administrator.",
        "clientScriptFileId after": "undefined",
        "clientScriptModulePath after": "undefined"
    },
    "Form: nothing set (control)": {
        "clientScriptFileId after": "undefined",
        "clientScriptModulePath after": "undefined"
    },
    "Form: own Suitelet's file alone (control)": {
        "1. set clientScriptFileId": "THROWS: INSUFFICIENT_PERMISSION: Permission Violation: You need  the 'Lists -> Documents and Files' permission to access this page. Please contact your account administrator.",
        "clientScriptFileId after": "undefined",
        "clientScriptModulePath after": "undefined"
    },
    "Form: own Suitelet's file, then made-up path": {
        "1. set clientScriptFileId": "THROWS: INSUFFICIENT_PERMISSION: Permission Violation: You need  the 'Lists -> Documents and Files' permission to access this page. Please contact your account administrator.",
        "2. set clientScriptModulePath": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: <file>",
        "clientScriptFileId after": "undefined",
        "clientScriptModulePath after": "undefined"
    },
    "Form: own Suitelet's file, then own path": {
        "1. set clientScriptFileId": "THROWS: INSUFFICIENT_PERMISSION: Permission Violation: You need  the 'Lists -> Documents and Files' permission to access this page. Please contact your account administrator.",
        "2. set clientScriptModulePath": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: <file>",
        "clientScriptFileId after": "undefined",
        "clientScriptModulePath after": "undefined"
    },
    "Form: own path alone (control)": {
        "1. set clientScriptModulePath": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: <file>",
        "clientScriptFileId after": "undefined",
        "clientScriptModulePath after": "undefined"
    },
    "Form: own path, then a client script's file": {
        "1. set clientScriptModulePath": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: <file>",
        "2. set clientScriptFileId": "THROWS: INSUFFICIENT_PERMISSION: Permission Violation: You need  the 'Lists -> Documents and Files' permission to access this page. Please contact your account administrator.",
        "clientScriptFileId after": "undefined",
        "clientScriptModulePath after": "undefined"
    },
    "Form: own path, then made-up id": {
        "1. set clientScriptModulePath": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: <file>",
        "2. set clientScriptFileId": "THROWS: INSUFFICIENT_PERMISSION: Permission Violation: You need  the 'Lists -> Documents and Files' permission to access this page. Please contact your account administrator.",
        "clientScriptFileId after": "undefined",
        "clientScriptModulePath after": "undefined"
    },
    "Form: own path, then own Suitelet's file": {
        "1. set clientScriptModulePath": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: <file>",
        "2. set clientScriptFileId": "THROWS: INSUFFICIENT_PERMISSION: Permission Violation: You need  the 'Lists -> Documents and Files' permission to access this page. Please contact your account administrator.",
        "clientScriptFileId after": "undefined",
        "clientScriptModulePath after": "undefined"
    },
    "Form: path twice (control)": {
        "1. set clientScriptModulePath": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: <file>",
        "2. set clientScriptModulePath": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: <file>",
        "clientScriptFileId after": "undefined",
        "clientScriptModulePath after": "undefined"
    },
    "List: file id alone (control)": {
        "1. set clientScriptFileId": "THROWS: INSUFFICIENT_PERMISSION: Permission Violation: You need  the 'Lists -> Documents and Files' permission to access this page. Please contact your account administrator.",
        "clientScriptFileId after": "undefined",
        "clientScriptModulePath after": "undefined"
    },
    "List: file id, then own path": {
        "1. set clientScriptFileId": "THROWS: INSUFFICIENT_PERMISSION: Permission Violation: You need  the 'Lists -> Documents and Files' permission to access this page. Please contact your account administrator.",
        "2. set clientScriptModulePath": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: <file>",
        "clientScriptFileId after": "undefined",
        "clientScriptModulePath after": "undefined"
    },
    "List: own path alone (control)": {
        "1. set clientScriptModulePath": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: <file>",
        "clientScriptFileId after": "undefined",
        "clientScriptModulePath after": "undefined"
    },
    "List: own path, then file id": {
        "1. set clientScriptModulePath": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: <file>",
        "2. set clientScriptFileId": "THROWS: INSUFFICIENT_PERMISSION: Permission Violation: You need  the 'Lists -> Documents and Files' permission to access this page. Please contact your account administrator.",
        "clientScriptFileId after": "undefined",
        "clientScriptModulePath after": "undefined"
    },
    "a client script's file found": true,
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "file id in the cases that name none": "a client script's file",
    "own Suitelet's file found": true
}
```

Permissions (the level the probe's execution role held of each key it declared, read in the host):

```json
{
    "ADMI_CUSTOMSCRIPT": "VIEW"
}
```

Usage (governance units remaining before and after the run; information only, never part of the expected output):

```json
{
    "RESTlet": {
        "after": 4990,
        "before": 5000
    },
    "Suitelet": {
        "after": 980,
        "before": 1000
    }
}
```

## Explanation

**This run does not answer the question.** Neither property could be set even on its own, so no case ever had both:

- **`clientScriptFileId`** threw `INSUFFICIENT_PERMISSION` for every id, the made-up one included: setting it needs the Documents and Files permission, which the probe's execution role did not have.
- **`clientScriptModulePath`** threw `MODULE_DOES_NOT_EXIST` for the made-up path and for the relative path of the probe's own file. So NetSuite looks for the module when the property is set, and did not find that relative path from the Suitelet host. Where it looked was not checked, since the output masks the path.

In the paired cases each property threw the same error as in its control, and both read back as `undefined` afterwards. `PROPERTY_VALUE_CONFLICT`, which Oracle's pages for both properties name, was never seen. That is no evidence against it, because the first value was never stored.

To settle it, a new probe needs the Documents and Files permission (`LIST_FILECABINET` at `VIEW`) and the absolute path of a client script that exists.

There is no `serverwidget-client-script-conflict.expect.json`.

## Decision

- That setting both throws stays **unverified**. [`noConflictingClientScriptProps`](../../rules/noConflictingClientScriptProps.md) does not change: no source contradicts Oracle's claim, so it may ship marked as unverified ([Contradictions](../../rule-priority.md#contradictions)). Its comment says that this run could not test it.
- What the next probe needs is lesson 39 in [`automation.md`](../automation.md#lessons-specific-to-this-repository). The item on #347 stays open.

**Settled since (2026-12-27):** with files that exist, setting both throws `PROPERTY_VALUE_CONFLICT` in either order: [serverwidget-client-script-conflict-real-file](serverwidget-client-script-conflict-real-file.md).
