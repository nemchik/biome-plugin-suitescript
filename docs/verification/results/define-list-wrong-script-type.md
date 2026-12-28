# In a `define` list, `N/error` in a 2.1 or 2.x client script, and `N/currentRecord` or `N/ui/dialog` in a 2.1 Suitelet, are accepted, and `N/task` in a 2.1 client script is refused

- **NetSuite version:** 2026.2
- **Account type:** sandbox ("Execute SuiteScript 2.x Server Scripts as" 2.0, "Execute SuiteScript 2.0 Server Scripts as 2.1" unchecked; read before and after the first round, not in the second, not changed)
- **Date:** 2026-12-26
- **Method:** hand check by an agent with the maintainer's authorization in that session ([ADR 0015](../../adr/0015-agents-run-hand-checks-only-when-the-maintainer-authorizes-them.md)), not a runner probe: `project:deploy` of a disposable SDF project with SuiteCloud CLI 4.1.1, one new script record per deploy (the controls of the second round together in one), status Testing; each Suitelet that was created was then opened with a same-origin request in the logged-in browser, and the client scripts of the second round ran in Chrome on the create page of a custom record type made for the check
- **Script type:** Suitelet, RESTlet, scheduled script, client script, bundle installation script
- **Contradictions settled:** C-055 (`N/currentRecord` and `N/ui/dialog` as `define` dependencies), C-065
- **Issue:** [#347](https://github.com/nemchik/biome-plugin-suitescript/issues/347)

Oracle's "Supported Script Types" table lists `N/currentRecord` and `N/ui/dialog` for client scripts, and `N/task` and `N/error` for server scripts. The first round tested `N/currentRecord`, `N/task` and a custom module; the second, the same day, tested `N/error` and `N/ui/dialog`.

## Test

### First round

A client-only module in a 2.1 Suitelet:

```js
/**
 * Hand check: client-only module in a server script.
 *
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/currentRecord"], (currentRecord) => ({
    onRequest(context) {
        let got;
        try {
            got = String(currentRecord.get());
        } catch (e) {
            got = "THROWS: " + e.name + ": " + e.message;
        }
        context.response.write(
            "ran: " + typeof currentRecord.get + " get: " + got,
        );
    },
}));
```

A server-only module in a 2.1 client script (a `clientscript` object with no deployment):

```js
/**
 * Hand check: server-only module in a client script.
 *
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
define(["N/task"], (task) => ({
    pageInit() {
        console.log("bpsev3 client ran: " + typeof task.create);
    },
}));
```

A custom module in a 2.1 bundle installation script (a `bundleinstallationscript` object with no deployment), deployed with the module, `bpsev3_lib.js`:

```js
/**
 * Hand check: custom module in a bundle installation script.
 *
 * @NApiVersion 2.1
 * @NScriptType BundleInstallationScript
 */
define(["./bpsev3_lib"], (lib) => ({
    beforeInstall() {
        log.debug({ title: "bpsev3", details: lib.name });
    },
}));
```

```js
/**
 * Hand check: a custom module for the bundle installation case.
 *
 * @NApiVersion 2.1
 */
define([], () => ({ name: "bpsev3_lib" }));
```

The Suitelet controls of [module-scope-calls-2-0](module-scope-calls-2-0.md) ran in the same session. No client script without the module was deployed as a control in this session; [unrunnable-entry-scripts](unrunnable-entry-scripts.md) (third round) has one, which was created.

### Second round

`N/error` in a 2.1 client script. The 2.x file differs only in the tag and the names:

```js
/**
 * Hand check: one module or use in a client script.
 *
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
define(["N/error"], function (error) {
    var early = typeof error.create;
    return {
        pageInit: function () {
            var late;
            try {
                late = (function () {
                    var x = error.create({
                        name: "BPSEV4",
                        message: "made",
                        notifyOff: true,
                    });
                    return x.name + "/" + x.message;
                })();
            } catch (e) {
                late = "THROWS: " + e.name + ": " + e.message;
            }
            window.bpsev4 = window.bpsev4 || {};
            window.bpsev4.cs_error_21 = "early: " + early + "; late: " + late;
            console.log("bpsev4 cs_error_21 ran: " + window.bpsev4.cs_error_21);
        },
    };
});
```

Each has a deployment on a custom record type that holds nothing else:

```xml
<clientscript scriptid="customscript_bpsev4_cs_error_21">
  <name>bpsev4_cs_error_21</name>
  <scriptfile>[/SuiteScripts/bpsev4/bpsev4_cs_error_21.js]</scriptfile>
  <scriptdeployments>
    <scriptdeployment scriptid="customdeploy_bpsev4_cs_error_21">
      <recordtype>[scriptid=customrecord_bpsev4_page]</recordtype>
      <status>TESTING</status>
      <isdeployed>T</isdeployed>
    </scriptdeployment>
  </scriptdeployments>
</clientscript>
```

The controls are client scripts in 2.1 and 2.x on the same record type that list `N/runtime` ([module-scope-calls-2-0](module-scope-calls-2-0.md), second round).

`N/ui/dialog` in a 2.1 Suitelet:

```js
/**
 * Hand check: N/ui/dialog in a server script.
 *
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/ui/dialog"], (dialog) => ({
    onRequest(context) {
        let got;
        try {
            got = String(dialog.alert({ title: "bpsev4", message: "m" }));
        } catch (e) {
            got = "THROWS: " + e.name + ": " + e.message;
        }
        context.response.write(
            "ran: " + typeof dialog.alert + " alert: " + got,
        );
    },
}));
```

In a 2.1 RESTlet and a 2.1 scheduled script, both with no deployment, so they were created but not run:

```js
/**
 * Hand check: N/ui/dialog in a server script.
 *
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
define(["N/ui/dialog"], (dialog) => ({
    get: () => "ran: " + typeof dialog.alert,
}));
```

```js
/**
 * Hand check: N/ui/dialog in a server script.
 *
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 */
define(["N/ui/dialog"], (dialog) => ({
    execute() {
        log.audit({ title: "bpsev4", details: typeof dialog.alert });
    },
}));
```

## Results

First round:

- `N/currentRecord` in the Suitelet: created. It ran and wrote `ran: function get: undefined`, so `currentRecord.get()` returned `undefined` without an error.
- The custom module in the bundle installation script: created. It was not run.
- `N/task` in the client script: refused at `CUSTOM_OBJECT_CREATION`:

```text
ERROR: An error occurred during custom object creation.
Details: Fail to evaluate script: {"type":"error.SuiteScriptModuleLoaderError","name":"MODULE_DOES_NOT_EXIST","message":"Module does not exist: N/task.js","stack":[]}
```

Second round:

| Module        | Script                | Deploy  | Run                                  |
| ------------- | --------------------- | ------- | ------------------------------------ |
| `N/error`     | client script, 2.1    | created | `early: function; late: BPSEV4/made` |
| `N/error`     | client script, 2.x    | created | `early: function; late: BPSEV4/made` |
| `N/ui/dialog` | Suitelet, 2.1         | created | `ran: function alert: null`          |
| `N/ui/dialog` | RESTlet, 2.1          | created | not run                              |
| `N/ui/dialog` | scheduled script, 2.1 | created | not run                              |

The `N/runtime` controls were created and ran.

## Explanation

`N/error` loads in a client script, and `error.create()` returns an error with the name and message it was given, although Oracle's table lists the module for server scripts. So server-only in Oracle's table does not mean that a client script which lists the module is refused: `N/task` is, `N/error` is not.

`N/ui/dialog` in the Suitelet does what it did when loaded with `require` ([server-dialog-calls](server-dialog-calls.md)): `alert` shows nothing and returns `null`.

The `N/currentRecord` Suitelet matches what `require` did in a RESTlet: the module loads and gives nothing ([server-promises-other-modules](server-promises-other-modules.md)). The refusal of `N/task` in the client script is the one a made-up module gets, so the file is unrunnable.

Not tested here: any other client-only or server-only module (the server-only ones in a client script were tested later: [client-script-server-modules](client-script-server-modules.md)), any script type or version not named above, throwing an error made with `N/error` in a client script, running the RESTlet and the scheduled script, and running the bundle installation script, which needs a bundle install.

## Decision

No rule was changed with this page. For [#347](https://github.com/nemchik/biome-plugin-suitescript/issues/347) and `noWrongScriptTypeModules`:

- A client-only module in a server script does the wrong thing quietly, which stays an `error` in `recommended` ([ADR 0013](../../adr/0013-rule-severity-means-it-breaks-or-it-should-not-be-done.md)). Verified for `N/currentRecord` and `N/ui/dialog` in a 2.1 Suitelet. NetSuite created the 2.1 Suitelet, RESTlet and scheduled script that list `N/ui/dialog`, so `minimal` should not report that.
- `N/task` in a client script's `define` list meets the criterion for `minimal`. The other server-only modules were tested the next day: all but `N/dataset` and `N/workbook` are refused too ([client-script-server-modules](client-script-server-modules.md)).
- `N/error` in a client script works in the 2.1 and 2.x scripts tested, so the rule's report on it there is false. Taking `N/error` out of `SERVER_ONLY_MODULES` is the maintainer's decision; 2.0 was not tested.
- A custom module does not stop NetSuite from creating a bundle installation script. Whether the script then fails is still unverified.

## Cleanup

After each round, every script record with its deployment, every file and the folder were deleted the same day, and after the second the custom record type, by posting each object's own edit form after checking its id and name, and the folder with `N/record`. A SuiteQL query afterwards found no script, deployment, file or folder with the check's prefix, and after the second round no record type. No setting was changed.
