# NetSuite refuses a 2.1 client script that lists a server-only module in `define`, except `N/dataset`, `N/workbook` and `N/error`

- **NetSuite version:** 2026.2
- **Account type:** sandbox (the "Execute SuiteScript 2.x Server Scripts as" preferences were not read in this check)
- **Date:** 2026-12-27
- **Method:** hand check by an agent with the maintainer's authorization in that session ([ADR 0015](../../adr/0015-agents-run-hand-checks-only-when-the-maintainer-authorizes-them.md)), not a runner probe: `project:deploy` of a disposable SDF project with SuiteCloud CLI 4.1.1. SDF stops creating objects at the first one that fails, so the same project was deployed again after each refusal, without the script that was refused, until the rest deployed
- **Script type:** client script
- **Contradictions settled:** none
- **Issue:** [#347](https://github.com/nemchik/biome-plugin-suitescript/issues/347)

Oracle's "Supported Script Types" table lists 27 modules for server scripts only, which is `SERVER_ONLY_MODULES` in `src/lib/module-script-types.ts`. [define-list-wrong-script-type](define-list-wrong-script-type.md) showed that a 2.1 client script may list `N/error` and that one that lists `N/task` is refused. This page asks the same of the other 25.

## Test

One client script file per module, each with a `clientscript` object of its own and no deployment. The file for `N/auth`:

```js
/**
 * Hand check: one module in a client script.
 *
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
define(["N/auth"], (loaded) => {
    // Only names are listed: nothing of the module is called.
    const note = (when) => {
        if (typeof window === "undefined") return;
        window.bpsev5 = window.bpsev5 || {};
        window.bpsev5[when] = {
            type: typeof loaded,
            members: loaded ? Object.getOwnPropertyNames(loaded).sort() : [],
        };
    };
    note("define");
    return {
        pageInit() {
            note("pageInit");
        },
    };
});
```

```xml
<clientscript scriptid="customscript_bpsev5_cs_auth">
  <name>bpsev5_cs_auth</name>
  <scriptfile>[/SuiteScripts/bpsev5/bpsev5_cs_auth.js]</scriptfile>
</clientscript>
```

The others differ only in the module and the names. The controls are the same file with `N/record`, which client scripts support, and with `N/task`.

For the record form, this User Event was deployed on a custom record type of the check. The address of the form named the file to attach, in the parameter `bpsev5m`:

```js
/**
 * Hand check: attaches one client script file to the form of the check's own record type.
 *
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define([], () => ({
    beforeLoad(context) {
        const parameters =
            (context.request && context.request.parameters) || {};
        const slug = String(parameters.bpsev5m || "");
        let attached = "none";
        if (/^[a-z_]+$/.test(slug)) {
            try {
                context.form.clientScriptModulePath =
                    "/SuiteScripts/bpsev5/bpsev5_cs_" + slug + ".js";
                attached = slug;
            } catch (e) {
                attached = "THROWS: " + e.name + ": " + e.message;
            }
        }
        // Collects what the page reports, and keeps an alert from blocking the browser.
        const hook = [
            "window.bpsev5attached = " +
                JSON.stringify(attached).replace(/</g, "\\u003c"),
            "window.bpsev5log = []",
            "window.alert = function (m) { window.bpsev5log.push('alert: ' + m); }",
            "window.addEventListener('error', function (e) { window.bpsev5log.push('error: ' + e.message); })",
            "window.addEventListener('unhandledrejection', function (e) { window.bpsev5log.push('rejection: ' + (e.reason && e.reason.name) + ': ' + (e.reason && e.reason.message)); })",
        ].join(";\n");
        const field = context.form.addField({
            id: "custpage_bpsev5_hook",
            label: "hook",
            type: "inlinehtml",
        });
        field.defaultValue = "<script>" + hook + ";</script>";
    },
}));
```

For `require`, this ran in the browser on a new form of the same record type, once for each module `m` and each time on a freshly loaded form:

```js
window.RQ = {};
const t0 = Date.now();
require([m], (x) => {
    RQ[m] = typeof x + " after " + (Date.now() - t0);
}, (e) => {
    RQ[m] = "FAILS " + e.message + " after " + (Date.now() - t0);
});
```

And this, once, for the calls of `N/dataset` and `N/workbook`:

```js
window.FN = {};
require(["N/dataset", "N/workbook"], (d, wb) => {
    const t = (k, fn) => {
        try {
            const v = fn();
            FN[k] = typeof v + " " + (JSON.stringify(v) || "").slice(0, 160);
            return v;
        } catch (e) {
            FN[k] = "THROWS " + e.name + ": " + e.message;
        }
    };
    const c = t("createColumn", () =>
        d.createColumn({ fieldId: "name", alias: "name" }),
    );
    const ds = t("create", () => d.create({ type: "currency", columns: [c] }));
    t("run", () => {
        const r = ds.run();
        return r.results ? r.results.length : Object.keys(r).join(",");
    });
    t("list", () => d.list().length > -1);
    t("sort", () => wb.createSort({ ascending: false }));
    t("workbook.create", () => wb.create({ name: "x" }));
    t("workbook.list", () => wb.list().length > -1);
    FN.done = true;
}, (e) => {
    FN.failed = e.message;
});
```

## Results

| Module                          | Script record |
| ------------------------------- | ------------- |
| `N/record` (control)            | created       |
| `N/task` (control)              | refused       |
| `N/auth`                        | refused       |
| `N/cache`                       | refused       |
| `N/certificateControl`          | refused       |
| `N/compress`                    | refused       |
| `N/config`                      | refused       |
| `N/crypto`                      | refused       |
| `N/crypto/certificate`          | refused       |
| `N/dataset`                     | created       |
| `N/documentCapture`             | refused       |
| `N/encode`                      | refused       |
| `N/file`                        | refused       |
| `N/https/clientCertificate`     | refused       |
| `N/keyControl`                  | refused       |
| `N/llm`                         | refused       |
| `N/machineTranslation`          | refused       |
| `N/pgp`                         | refused       |
| `N/piremoval`                   | refused       |
| `N/plugin`                      | refused       |
| `N/redirect`                    | refused       |
| `N/render`                      | refused       |
| `N/sftp`                        | refused       |
| `N/task/accounting/recognition` | refused       |
| `N/ui/serverWidget`             | refused       |
| `N/workbook`                    | created       |
| `N/workflow`                    | refused       |

Every file uploaded, and `project:validate` found no error in any of them. Each refusal came at `CUSTOM_OBJECT_CREATION` and has the same text, with the name of the module:

```text
ERROR: An error occurred during custom object creation.
Details: Fail to evaluate script: {"type":"error.SuiteScriptModuleLoaderError","name":"MODULE_DOES_NOT_EXIST","message":"Module does not exist: N/auth.js","stack":[]}
```

**On a record form.** A User Event set each file as the `clientScriptModulePath` of a new record's form in `beforeLoad`, which needs no script record. NetSuite took the files with `N/record`, `N/dataset` and `N/workbook`, and each module arrived in the browser as an object with its members. For the 23 others and `N/task` the assignment threw on the server:

```text
FAIL_TO_EVALUATE_SCRIPT_1: Fail to evaluate script: {"type":"error.SuiteScriptModuleLoaderError","name":"MODULE_DOES_NOT_EXIST","message":"Module does not exist: N/crypto.js",...}
```

**With `require` in the browser**, one module per freshly loaded form:

| Module                                                       | Result                                                                                                   |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| `N/currency` (control), `N/error`, `N/dataset`, `N/workbook` | loaded                                                                                                   |
| `N/file`                                                     | `require` itself throws `INVALID_MODULE_DEPENDENCY_1: Invalid module dependency: N/file`                 |
| the 22 others and `N/task`                                   | `Load timeout for modules: N/auth` (with the module's name) to the error callback, after 7 to 11 seconds |

After several failed loads on one form, further modules got no answer at all, so each module had a form of its own.

**`N/dataset` and `N/workbook` work there too.** On the form, `dataset.create()` with one column of currencies and `run()` returned results, and `dataset.list()`, `workbook.create()`, `workbook.createSort()` and `workbook.list()` returned without an error.

## Explanation

When NetSuite creates the script record of a client script it loads the modules in the `define` list, and 23 of the 25 modules are not there for a client script. The error is the one a made-up module gets ([unrunnable-entry-scripts](unrunnable-entry-scripts.md)), so such a file is unrunnable.

`N/dataset` and `N/workbook` are there, although Oracle's table lists them for server scripts. They also load in the browser, and a dataset can be run there.

The refusal does not depend on a script record: attaching the file to a form fails in the same way, on the server. In `require` the failure comes late and only to an error callback, except for `N/file`.

Not tested: 2.0 and 2.x client scripts, a library that lists one of these modules, and pivots, charts and saved workbooks in the browser. The `pageInit` of the attached files was not seen to run, for the control either, so nothing is said about it.

## Decision

No rule was changed with this page. For `noWrongScriptTypeModules` and `minimal`:

- A 2.1 client script that lists one of the 23 modules, or `N/task`, in `define` meets the criterion of [ADR 0016](../../adr/0016-minimal-reports-only-verified-unrunnable-files.md): NetSuite refuses to create its script record.
- `N/dataset` and `N/workbook`, like `N/error`, do not meet it: the rule's reports for them in a 2.1 client script are false.

Whether a rule changes is the maintainer's decision.

## Cleanup

The script records, deployments, files and both record types were deleted, and a SuiteQL query found none of them. Only what belongs to the event subscribers is left ([event-subscriber-entry-point](event-subscriber-entry-point.md)).
