# A `define` list with `N/currentRecord` in a Suitelet or a custom module in a bundle installation script is accepted, and `N/task` in a client script is refused

- **NetSuite version:** 2026.2
- **Account type:** sandbox ("Execute SuiteScript 2.x Server Scripts as" 2.0, "Execute SuiteScript 2.0 Server Scripts as 2.1" unchecked; read before and after, not changed)
- **Date:** 2026-12-26
- **Method:** hand check by an agent with the maintainer's authorization in that session ([ADR 0015](../../adr/0015-agents-run-hand-checks-only-when-the-maintainer-authorizes-them.md)), not a runner probe: `project:deploy` of a disposable SDF project with SuiteCloud CLI 4.1.1, one new script record per deploy, status Testing; each Suitelet that was created was then opened with a same-origin request in the logged-in browser
- **Script type:** Suitelet, client script, bundle installation script
- **Contradictions settled:** C-055 (`N/currentRecord` as a `define` dependency of a Suitelet)
- **Issue:** [#347](https://github.com/nemchik/biome-plugin-suitescript/issues/347)

Oracle's "Supported Script Types" table lists `N/currentRecord` for client scripts and `N/task` for server scripts.

## Test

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

## Results

- `N/currentRecord` in the Suitelet: created. It ran and wrote `ran: function get: undefined`, so `currentRecord.get()` returned `undefined` without an error.
- The custom module in the bundle installation script: created. It was not run.
- `N/task` in the client script: refused at `CUSTOM_OBJECT_CREATION`:

```text
ERROR: An error occurred during custom object creation.
Details: Fail to evaluate script: {"type":"error.SuiteScriptModuleLoaderError","name":"MODULE_DOES_NOT_EXIST","message":"Module does not exist: N/task.js","stack":[]}
```

## Explanation

The Suitelet matches what `require` did in a RESTlet: the module loads and gives nothing ([server-promises-other-modules](server-promises-other-modules.md)). The client script's refusal is the one a made-up module gets, so the file is unrunnable.

Not tested: any other client-only or server-only module, other script types, 2.0 or 2.x, and running the bundle installation script, which needs a bundle install.

## Decision

No rule was changed with this page. For [#347](https://github.com/nemchik/biome-plugin-suitescript/issues/347) and `noWrongScriptTypeModules`:

- A client-only module in a server script does the wrong thing quietly, which stays an `error` in `recommended` ([ADR 0013](../../adr/0013-rule-severity-means-it-breaks-or-it-should-not-be-done.md)). Verified for `N/currentRecord` in a Suitelet.
- `N/task` in a client script's `define` list meets the criterion for `minimal`. For the other server-only modules that is not tested: check each, or show the mechanism, before `minimal` reports them.
- A custom module does not stop NetSuite from creating a bundle installation script. Whether the script then fails is still unverified.

## Cleanup

Every script record with its deployment, every file and the folder were deleted the same day, by posting each object's own edit form after checking its id and name, and the folder with `N/record`. A SuiteQL query afterwards found no script, deployment, file or folder with the check's prefix. No setting was changed.
