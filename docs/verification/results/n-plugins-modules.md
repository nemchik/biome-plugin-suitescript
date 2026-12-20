# The `N/plugins/*` modules do not exist, so listing one in `define` makes a Suitelet, a library or a running Custom GL Lines plug-in unrunnable

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-20
- **Account features:** Custom GL Lines (`CUSTOMGLLINES`), Server SuiteScript (`SERVERSIDESCRIPTING`) and Client SuiteScript enabled throughout
- **Method:** hand check by an agent with the maintainer's authorization (ADR 0015), not a runner probe: files uploaded to the File Cabinet (`SuiteScripts`) through the UI's file form; Customization > Scripting > Scripts > New ("Create Script Record") tried on each entry file; for the control, the script record saved in the UI, a deployment (status Testing) created with `N/record` from a page console, and the Suitelet opened with a same-origin `fetch` in the logged-in browser session; everything deleted afterwards (see Cleanup). Second round the same day: SuiteCloud `project:validate` and `project:deploy` of a disposable SDF project, one plug-in object per deploy, read back with SuiteQL and deleted (see "Second round"). Third round the same day: one 2.1 Custom GL Lines plug-in run on journal saves, control first (see "Third round")
- **Script type:** Suitelet (2.1); Custom GL Lines, Financial Institution Connectivity and Financial Institution Parser plug-ins tried at script record creation only (UI), then created with SDF (second round); a Custom GL Lines plug-in run (third round); no FI plug-in was run
- **Contradictions settled:** none
- **Issue:** [#265](https://github.com/nemchik/biome-plugin-suitescript/pull/265)

The type definitions (`@hitc/netsuite-types` 2026.2.11) declare three modules under `N/plugins/`: `N/plugins/glPlugin`, `N/plugins/fiConnectivityPlugin` and `N/plugins/fiParserPlugin`. Each holds only interfaces and type aliases, like `N/types` ([n-types-load](n-types-load.md)). No Oracle agent skill names them. `scripts/sync-modules.ts` leaves them out of the module list, so `noUnknownModuleDependency` reports any of them as a `define` dependency; whether NetSuite can load them had not been tested.

## Test

Four Suitelets, one per module plus a made-up `N/plugins/bogus`, each listing the module as its only `define` dependency. The `glPlugin` one (`bpsplg_sl_fic.js` and `bpsplg_sl_fip.js` differ only in the module name, and `bpsplg_sl_bogus.js` names `N/plugins/bogus`):

```js
/**
 * Hand check (biome-plugin-suitescript #265): a 2.1 Suitelet that lists
 * N/plugins/glPlugin as a define dependency.
 *
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/plugins/glPlugin"], (plugin) => ({
    onRequest: (context) => {
        context.response.write(
            JSON.stringify({
                file: "bpsplg_sl_gl",
                typeof: typeof plugin,
                keys:
                    plugin && typeof plugin === "object"
                        ? Object.keys(plugin)
                        : null,
            }),
        );
    },
}));
```

Four libraries, each listing one of the same modules as its only `define` dependency, and a control library with `N/runtime`. `bpsplg_lib_gl.js` (the `fic`, `fip` and `bogus` ones differ only in the module name):

```js
/**
 * Hand check (biome-plugin-suitescript #265): a library that lists
 * N/plugins/glPlugin as a define dependency, loaded lazily by bpsplg_sl_ctrl.js.
 *
 * @NApiVersion 2.1
 */
define(["N/plugins/glPlugin"], (plugin) => ({
    name: "lib_gl",
    typeof: typeof plugin,
    keys: plugin && typeof plugin === "object" ? Object.keys(plugin) : null,
}));
```

```js
/**
 * Hand check (biome-plugin-suitescript #265): control library, lists only
 * N/runtime, loaded lazily by bpsplg_sl_ctrl.js.
 *
 * @NApiVersion 2.1
 */
define(["N/runtime"], (runtime) => ({
    name: "lib_ctrl",
    typeof: typeof runtime,
}));
```

The control Suitelet, which lists only `N/runtime` and loads everything else with `require` inside `onRequest`:

```js
/**
 * Hand check (biome-plugin-suitescript #265): the control Suitelet. Lists only
 * N/runtime, and inside onRequest loads each N/plugins module, a made-up one
 * and N/runtime with require (callback form and synchronous form), and each
 * bpsplg_lib_* library (bpsplg_lib_ctrl lists only N/runtime; each other one
 * lists one of them as a define dependency) by absolute path, with
 * the callback form.
 *
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/runtime"], (runtime) => ({
    onRequest: (context) => {
        const result = { control: typeof runtime.getCurrentScript };
        const describe = (m) => ({
            typeof: typeof m,
            keys: m && typeof m === "object" ? Object.keys(m) : null,
        });
        const names = [
            "N/runtime",
            "N/plugins/glPlugin",
            "N/plugins/fiConnectivityPlugin",
            "N/plugins/fiParserPlugin",
            "N/plugins/bogus",
            "/SuiteScripts/bpsplg_lib_ctrl",
            "/SuiteScripts/bpsplg_lib_gl",
            "/SuiteScripts/bpsplg_lib_fic",
            "/SuiteScripts/bpsplg_lib_fip",
            "/SuiteScripts/bpsplg_lib_bogus",
        ];
        for (const name of names) {
            const state = { called: "neither, before require returned" };
            try {
                require([name], (m) => {
                    state.called = "success";
                    Object.assign(state, describe(m));
                }, (e) => {
                    state.called = `error: ${e?.name}: ${e?.message}`;
                });
            } catch (e) {
                state.called = `THROWS: ${e.name}: ${e.message}`;
            }
            result[`require(['${name}'])`] = state;
            if (name.startsWith("N/")) {
                try {
                    const m = require(name);
                    result[`require('${name}')`] = describe(m);
                } catch (e) {
                    result[`require('${name}')`] =
                        `THROWS: ${e.name}: ${e.message}`;
                }
            }
        }
        context.response.write(JSON.stringify(result, null, 1));
    },
}));
```

Three plug-in files, each listing its matching module as a `define` dependency, and a Custom GL control without it. `bpsplg_gl.js`:

```js
/**
 * Hand check (biome-plugin-suitescript #265): a 2.1 Custom GL Lines plug-in
 * that lists N/plugins/glPlugin as a define dependency.
 *
 * @NApiVersion 2.1
 * @NScriptType CustomGLPlugin
 */
define(["N/log", "N/plugins/glPlugin"], (log, plugin) => ({
    customizeGlImpact: (context) => {
        log.audit("bpsplg gl", JSON.stringify({ typeof: typeof plugin }));
    },
}));
```

`bpsplg_fic.js` (`@NScriptType FiConnectivityPlugin`, `define(["N/plugins/fiConnectivityPlugin"], ...)` returning `getConfigurationIFrameUrl`, `getAccounts` and `getTransactionData`), `bpsplg_fip.js` (`@NScriptType FiParserPlugin`, `define(["N/plugins/fiParserPlugin"], ...)` returning `parseData`, `getStandardTransactionCodes`, `getExpenseCodes` and `getConfigurationPageUrl`) and `bpsplg_gl_ctrl.js` (`bpsplg_gl.js` with only `N/log`).

Steps:

1. Upload all files to `SuiteScripts` with the File Cabinet's file form.
2. For each entry file, Customization > Scripting > Scripts > New, select the file, "Create Script Record".
3. For the control Suitelet only (the one that got the script record form): save the script record, create a deployment (status Testing), and open it.

## Results

**Upload:** every file uploaded without complaint, the three plug-in files included.

**Script record creation** (the "Notice" page NetSuite showed after "Create Script Record"):

| File                 | `define` dependency              | Result                                                                                                                                                                                  |
| -------------------- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bpsplg_sl_ctrl.js`  | `N/runtime`                      | script record form shown; saved                                                                                                                                                         |
| `bpsplg_sl_gl.js`    | `N/plugins/glPlugin`             | `Fail to evaluate script: {"type":"error.SuiteScriptModuleLoaderError","name":"MODULE_DOES_NOT_EXIST","message":"Module does not exist: N/plugins/glPlugin.js","stack":[]}`             |
| `bpsplg_sl_fic.js`   | `N/plugins/fiConnectivityPlugin` | `Fail to evaluate script: {"type":"error.SuiteScriptModuleLoaderError","name":"MODULE_DOES_NOT_EXIST","message":"Module does not exist: N/plugins/fiConnectivityPlugin.js","stack":[]}` |
| `bpsplg_sl_fip.js`   | `N/plugins/fiParserPlugin`       | `Fail to evaluate script: {"type":"error.SuiteScriptModuleLoaderError","name":"MODULE_DOES_NOT_EXIST","message":"Module does not exist: N/plugins/fiParserPlugin.js","stack":[]}`       |
| `bpsplg_sl_bogus.js` | `N/plugins/bogus`                | `Fail to evaluate script: {"type":"error.SuiteScriptModuleLoaderError","name":"MODULE_DOES_NOT_EXIST","message":"Module does not exist: N/plugins/bogus.js","stack":[]}`                |
| `bpsplg_gl.js`       | `N/log`, `N/plugins/glPlugin`    | `Invalid script type: CUSTOMGLLINES`                                                                                                                                                    |
| `bpsplg_gl_ctrl.js`  | `N/log`                          | `Invalid script type: CUSTOMGLLINES`                                                                                                                                                    |
| `bpsplg_fic.js`      | `N/plugins/fiConnectivityPlugin` | `Invalid script type: FICONNECTIVITY`                                                                                                                                                   |
| `bpsplg_fip.js`      | `N/plugins/fiParserPlugin`       | `Invalid script type: FIPARSER`                                                                                                                                                         |

**The control Suitelet's response** (the 17 `N/runtime` keys collapsed to a count; nothing else changed):

```json
{
    "control": "function",
    "require(['N/runtime'])": {
        "called": "success",
        "typeof": "object",
        "keys": "17 keys"
    },
    "require('N/runtime')": { "typeof": "object", "keys": "17 keys" },
    "require(['N/plugins/glPlugin'])": {
        "called": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: N/plugins/glPlugin.js"
    },
    "require('N/plugins/glPlugin')": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: N/plugins/glPlugin.js",
    "require(['N/plugins/fiConnectivityPlugin'])": {
        "called": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: N/plugins/fiConnectivityPlugin.js"
    },
    "require('N/plugins/fiConnectivityPlugin')": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: N/plugins/fiConnectivityPlugin.js",
    "require(['N/plugins/fiParserPlugin'])": {
        "called": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: N/plugins/fiParserPlugin.js"
    },
    "require('N/plugins/fiParserPlugin')": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: N/plugins/fiParserPlugin.js",
    "require(['N/plugins/bogus'])": {
        "called": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: N/plugins/bogus.js"
    },
    "require('N/plugins/bogus')": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: N/plugins/bogus.js",
    "require(['/SuiteScripts/bpsplg_lib_ctrl'])": {
        "called": "success",
        "keys": ["name", "typeof"],
        "typeof": "object"
    },
    "require(['/SuiteScripts/bpsplg_lib_gl'])": {
        "called": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: N/plugins/glPlugin.js"
    },
    "require(['/SuiteScripts/bpsplg_lib_fic'])": {
        "called": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: N/plugins/fiConnectivityPlugin.js"
    },
    "require(['/SuiteScripts/bpsplg_lib_fip'])": {
        "called": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: N/plugins/fiParserPlugin.js"
    },
    "require(['/SuiteScripts/bpsplg_lib_bogus'])": {
        "called": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: N/plugins/bogus.js"
    }
}
```

The response was reformatted (one entry a line); the values are verbatim. A first run of the control loaded the libraries by relative path (`./bpsplg_lib_gl`); inside `onRequest` that resolved to the File Cabinet root (`Module does not exist: /bpsplg_lib_gl.js` for every library), so the libraries were switched to absolute paths, a control library added, and the Suitelet file replaced before the run above.

## Explanation

None of the three `N/plugins/*` modules exists in a 2.1 server script. Listed as a Suitelet's `define` dependency, each makes NetSuite refuse the script record with `MODULE_DOES_NOT_EXIST`, exactly as `N/types` and the made-up `N/plugins/bogus` do; loaded with `require` inside a running Suitelet, each throws `MODULE_DOES_NOT_EXIST` (the callback form throws at once and never calls its error callback); a library that lists one as a `define` dependency throws the same error every time it loads, while a library with `N/runtime` loads. So the type definitions' `N/plugins/*` files are type-only, like `N/types`, at least outside a plug-in (the third round shows a running Custom GL Lines plug-in does not get `N/plugins/glPlugin` either).

Not tested: whether a plug-in of the matching type gets these modules. Scripts > New refuses every 2.1 Custom GL Lines, Financial Institution Connectivity and Financial Institution Parser file with `Invalid script type: ...` before it evaluates the file (the Custom GL control without any `N/plugins` dependency was refused the same way), and Customization > Plug-ins > Plug-in Implementations > New offers 1.0 plug-in types only. A 2.1 Custom GL Lines plug-in is created with SDF ([custom-gl-plugin-21](custom-gl-plugin-21.md)); the second round below does that, and shows SDF creation does not settle it either.

## Decision

`noUnknownModuleDependency` keeps reporting `N/plugins/*` as a `define` dependency: in a Suitelet (and so, by ADR 0016, in any server entry script), and in a library, which is unrunnable as its section of ADR 0016 defines it. Its message for these three should match the one for `N/types` (they exist only in the type definitions; reference their types with a JSDoc `import()`), and `scripts/sync-modules.ts` cites this page for its `SKIP`. A file that declares one of the three plug-in types (`CustomGLPlugin`, `FiConnectivityPlugin`, `FiParserPlugin`) stays unverified after the second round, so `noUnknownModuleDependency` does not report these three modules there until a plug-in of that type is run with one (second round, Decision). Superseded by the third round.

## Second round: plug-ins created with SDF (2026-12-20)

### Test

A disposable SDF project (account customization, the existing `suitescript-verify` auth id; no new credentials) with one 2.1 file and one script object per case, deployed one case per `project:deploy` run. The manifest required `SERVERSIDESCRIPTING`, plus `CUSTOMGLLINES` for the Custom GL cases. Every object had `<status>TESTING</status>` and `<loglevel>DEBUG</loglevel>`. The Custom GL file with the module (`bpsplg2_gl.js`):

```js
/**
 * Hand check (biome-plugin-suitescript #265): a 2.1 Custom GL Lines plug-in that lists
 * N/plugins/glPlugin as a define dependency.
 *
 * @NApiVersion 2.1
 * @NScriptType CustomGLPlugin
 */
define(["N/log", "N/plugins/glPlugin"], (log, plugin) => ({
    customizeGlImpact: (context) => {
        log.audit("bpsplg2 gl", JSON.stringify({ plugin: typeof plugin }));
    },
}));
```

```xml
<customglplugin scriptid="customscript_bpsplg2_gl">
  <name>bpsplg2 gl</name>
  <notifyowner>F</notifyowner>
  <scriptfile>[/SuiteScripts/bpsplg2_gl.js]</scriptfile>
  <loglevel>DEBUG</loglevel>
  <status>TESTING</status>
</customglplugin>
```

The other cases differ only in the `define` list (and the entry points for the FI types: `getConfigurationIFrameUrl`, `getAccounts`, `getTransactionData` for connectivity; `parseData`, `getStandardTransactionCodes`, `getExpenseCodes`, `getConfigurationPageUrl` for the parser) and the object type: `customglplugin`, `ficonnectivityplugin`, or `bankstatementparserplugin` (the SuiteCloud CLI's "Plug-in - Parser"; it has no other parser object type). After the first four deploys succeeded, four controls were added to show whether creation looks at `define` at all: a made-up `N/plugins/bogus` and a made-up `N/bogus` in a Custom GL plug-in, `N/plugins/bogus` in an FI connectivity plug-in, and the other type's module (`N/plugins/fiConnectivityPlugin`) in a Custom GL plug-in.

### Results

| Case   | Object                    | `@NScriptType`       | `define`                                  | `project:validate` | `project:deploy`     | `script.scripttype` |
| ------ | ------------------------- | -------------------- | ----------------------------------------- | ------------------ | -------------------- | ------------------- |
| glc    | customglplugin            | CustomGLPlugin       | `N/log`                                   | 0 errors           | SUCCESS, 20/20 steps | CUSTOMGLLINES       |
| gl     | customglplugin            | CustomGLPlugin       | `N/log`, `N/plugins/glPlugin`             | 0 errors           | SUCCESS, 20/20 steps | CUSTOMGLLINES       |
| glx    | customglplugin            | CustomGLPlugin       | `N/log`, `N/plugins/fiConnectivityPlugin` | not run            | SUCCESS, 20/20 steps | CUSTOMGLLINES       |
| glbog  | customglplugin            | CustomGLPlugin       | `N/log`, `N/plugins/bogus`                | not run            | SUCCESS, 20/20 steps | CUSTOMGLLINES       |
| glnb   | customglplugin            | CustomGLPlugin       | `N/log`, `N/bogus`                        | not run            | SUCCESS, 20/20 steps | CUSTOMGLLINES       |
| ficc   | ficonnectivityplugin      | FiConnectivityPlugin | none                                      | 0 errors           | SUCCESS, 20/20 steps | FICONNECTIVITY      |
| fic    | ficonnectivityplugin      | FiConnectivityPlugin | `N/plugins/fiConnectivityPlugin`          | 0 errors           | SUCCESS, 20/20 steps | FICONNECTIVITY      |
| ficbog | ficonnectivityplugin      | FiConnectivityPlugin | `N/plugins/bogus`                         | not run            | SUCCESS, 20/20 steps | FICONNECTIVITY      |
| fipc   | bankstatementparserplugin | FiParserPlugin       | none                                      | FAILED (below)     | not run              | -                   |
| fip    | bankstatementparserplugin | FiParserPlugin       | `N/plugins/fiParserPlugin`                | FAILED (below)     | not run              | -                   |

Every created record had `apiversion` 2.1 and one deployment, which SDF created with it. Both parser cases failed validation with:

```text
ERROR: The @NScriptType in the SuiteScripts/bpsplg2_fipc.js script must be set to one of the following values: bankstatementparserplugin
```

(`bpsplg2_fip.js` the same.) The value SDF demands, `BankStatementParserPlugin`, is the one NetSuite refused at object creation earlier the same day as an unsupported 2.1 script type, with `FIPARSER` in its list of supported types ([nscripttype-value-case](nscripttype-value-case.md) has the same list). No plug-in was configured, enabled or run, so no execution log entry exists.

### Explanation

SDF creates a 2.1 Custom GL Lines or FI Connectivity plug-in without evaluating its `define` dependencies: a plug-in that lists the made-up `N/bogus` or `N/plugins/bogus` is created exactly like one that lists `N/plugins/glPlugin` or nothing. A Suitelet is evaluated at creation (first round: `MODULE_DOES_NOT_EXIST`); these plug-in types are not. So creation says nothing about whether `N/plugins/*` exists inside a plug-in, and this round neither proves nor disproves it. Only a run would: for Custom GL, configure and enable the implementation, then save a transaction it applies to and read its execution log ([custom-gl-plugin-21](custom-gl-plugin-21.md) did that with a throwaway journal). That was not done here: enabling an implementation, even briefly, applies it to every journal saved in the shared sandbox meanwhile (one whose file fails to load could block those saves), and the journal leaves a deleted-record entry and consumes a number.

A 2.1 FI Parser plug-in cannot be created with SDF at 2026.2: its only object type requires `@NScriptType bankstatementparserplugin`, which the 2.1 loader rejects. (The first round's Scripts > New also refused `FiParserPlugin` with `Invalid script type: FIPARSER`. [nscripttype-value-case](nscripttype-value-case.md) does not conflict: its "saved x3" is the File Cabinet upload, and its `FIPARSER x3` is the script page Create Script Record redirected to, not a created record ([its note](nscripttype-value-case.md#note-2026-12-20-265-what-create-script-record-recorded)).)

### Decision

- Superseded by the third round. `noUnknownModuleDependency` (`minimal`) reports `N/plugins/glPlugin`, `N/plugins/fiConnectivityPlugin` and `N/plugins/fiParserPlugin` in `define` everywhere except a file whose `@NScriptType` is `CustomGLPlugin`, `FiConnectivityPlugin` or `FiParserPlugin`: a failure is verified for a Suitelet (so every server entry script, ADR 0016) and a library, and not for those plug-in types, where the type definitions are the only source and say the modules exist. A library that lists one stays reported.
- Open: whether a running 2.1 plug-in of one of those types gets its module. Settling it needs a Custom GL run (configure, enable, save and delete a journal) authorized for that purpose; FI Parser cannot be tested in 2.1 at all at 2026.2.
- Lesson for `automation.md`: SDF creation does not evaluate a plug-in's `define` dependencies (a `customglplugin` or `ficonnectivityplugin` listing `N/bogus` is created), so a hand check of what a plug-in can load needs a run; a `bankstatementparserplugin` object needs `@NScriptType bankstatementparserplugin`, which 2.1 rejects.

## Third round: a running Custom GL Lines plug-in (2026-12-20)

### Test

The maintainer authorized one Custom GL Lines run for this question (ADR 0015). A disposable SDF project (the existing `suitescript-verify` auth id) deployed one 2.1 `customglplugin` object, `<status>TESTING</status>` (it runs only for its owner) and `<loglevel>DEBUG</loglevel>`. Its Configure page was set to Transaction Type Journal only, one subsidiary and the primary accounting book (Asynchronous and Run in Closed Periods unchecked), and it was enabled on Manage Plug-In Implementations. Journals were created as the owner through the REST record service: one subsidiary, two expense lines of 1.00, a marker memo. Both versions of the file log only for that memo.

The control, deployed first:

```js
/**
 * Hand check (biome-plugin-suitescript #265): control, a 2.1 Custom GL Lines
 * plug-in that lists only N/log. Logs only for a journal whose memo is
 * "bpsgl marker".
 *
 * @NApiVersion 2.1
 * @NScriptType CustomGLPlugin
 */
define(["N/log"], (log) => ({
    customizeGlImpact: (context) => {
        const memo = context.transactionRecord.getValue({ fieldId: "memo" });
        if (!String(memo).startsWith("bpsgl marker")) return;
        log.audit("bpsgl control ran", JSON.stringify({ memo }));
    },
}));
```

Then the same implementation redeployed (SDF updated the object and kept the configuration and the enablement) with this file:

```js
/**
 * Hand check (biome-plugin-suitescript #265): a 2.1 Custom GL Lines plug-in
 * that lists N/plugins/glPlugin as a define dependency. Logs only for a
 * journal whose memo is "bpsgl marker".
 *
 * @NApiVersion 2.1
 * @NScriptType CustomGLPlugin
 */
define(["N/log", "N/plugins/glPlugin"], (log, plugin) => ({
    customizeGlImpact: (context) => {
        const memo = context.transactionRecord.getValue({ fieldId: "memo" });
        if (!String(memo).startsWith("bpsgl marker")) return;
        log.audit(
            "bpsgl test ran",
            JSON.stringify({
                memo,
                typeof: typeof plugin,
                keys:
                    plugin && typeof plugin === "object"
                        ? Object.keys(plugin)
                        : null,
            }),
        );
    },
}));
```

### Results

| Plug-in file                         | Journal memo           | Save                   | Execution log                                                                                                                                                                      |
| ------------------------------------ | ---------------------- | ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| control (`N/log`)                    | `bpsgl marker control` | saved                  | AUDIT `bpsgl control ran`, `{"memo":"bpsgl marker control"}`                                                                                                                       |
| test (`N/log`, `N/plugins/glPlugin`) | `bpsgl marker test`    | refused, nothing saved | SYSTEM `MODULE_DOES_NOT_EXIST`, `{"type":"error.SuiteScriptModuleLoaderError","name":"MODULE_DOES_NOT_EXIST","message":"Module does not exist: N/plugins/glPlugin.js","stack":[]}` |

The refused save's response (HTTP 400, `o:errorCode` `USER_ERROR`):

```text
Error while accessing a resource. {"type":"error.SuiteScriptModuleLoaderError","name":"MODULE_DOES_NOT_EXIST","message":"Module does not exist: N/plugins/glPlugin.js","stack":[]}.
```

A SuiteQL count of transactions with the test memo was 0.

### Explanation

A running 2.1 Custom GL Lines plug-in does not get `N/plugins/glPlugin`: listing it in `define` fails exactly like `N/plugins/bogus` and `N/types` elsewhere, and the plug-in's load failure refuses the transaction save it applies to. The control shows the implementation, its configuration and the journal path all worked, so the module is the only cause. Feature dependence was ruled out: Custom GL Lines and Server SuiteScript were enabled. Because the failure comes from loading the file, not from the memo check, every journal the owner saved in the configured subsidiary would have been refused while the test version was enabled (about two minutes).

Not run: FI Connectivity and FI Parser plug-ins (FI Connectivity needs a format profile and a bank connection; a 2.1 FI Parser cannot be created at 2026.2, second round).

### Decision

`noUnknownModuleDependency` (`minimal`) and `noInvalidModules` report `N/plugins/glPlugin`, `N/plugins/fiConnectivityPlugin` and `N/plugins/fiParserPlugin` in every file, plug-ins included: the failure is verified for a Suitelet, a library and a running Custom GL Lines plug-in, and by ADR 0016 a failure verified for one server type counts for all server types, the two FI plug-in types included. The plug-in exemption from the second round is dropped.

## Cleanup

Created in the sandbox by the agent and deleted the same day: 14 files in `SuiteScripts` (`bpsplg_*.js`; deleted with the file edit form's Delete), one Suitelet script record `customscript_bpsplg_sl_ctrl` (deleted with the script edit form's Delete) and its deployment `customdeploy_bpsplg_sl_ctrl` (deleted with `N/record` `record.delete`). The refused files never got a script record. A SuiteQL count afterwards found 0 script records, 0 deployments and 0 files with those names. No account setting, preference or feature was touched. Second round: 8 plug-in script records (`customscript_bpsplg2_*`) with the deployment SDF created for each, deleted by posting each plug-in page's edit form with Delete (the deployments went with them), and 8 files `SuiteScripts/bpsplg2_*.js`, deleted with the file edit form's Delete; the two parser cases failed validation and created nothing. A SuiteQL count afterwards found 0 script records, 0 deployments (by script id and by the deleted scripts) and 0 files with those names. Third round: one Custom GL Lines plug-in script record `customscript_bpsgl` (disabled on Manage Plug-In Implementations first, then deleted by posting its plug-in page's edit form with Delete; its deployment and configuration went with it), its file `SuiteScripts/bpsgl.js` (file edit form's Delete) and the control journal (`N/record` `record.delete` from a journal page); the test journal was never saved. The other plug-in implementations' enabled states were the same before and after. A SuiteQL count afterwards found 0 script records, 0 deployments, 0 files and 0 journals with those names or memos. The plug-in's two execution log entries stay.
