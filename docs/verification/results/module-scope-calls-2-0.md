# In a new 2.0 or 2.x Suitelet, `search.create()` at module scope is refused, and `getCurrentUser()`, `envType` and `format.format()` are accepted; `getCurrentUser()` is accepted in a 2.0 or 2.x client script

- **NetSuite version:** 2026.2
- **Account type:** sandbox ("Execute SuiteScript 2.x Server Scripts as" 2.0, "Execute SuiteScript 2.0 Server Scripts as 2.1" unchecked; read before and after the Suitelet round, not in the client script round, not changed)
- **Date:** 2026-12-26
- **Method:** hand check by an agent with the maintainer's authorization in that session ([ADR 0015](../../adr/0015-agents-run-hand-checks-only-when-the-maintainer-authorizes-them.md)), not a runner probe: `project:deploy` of a disposable SDF project with SuiteCloud CLI 4.1.1, one new script record per deploy (the controls of the second round together in one), status Testing; each Suitelet that was created was then opened with a same-origin request in the logged-in browser, and each client script ran in Chrome on the create page of a custom record type made for the check
- **Script type:** Suitelet, client script
- **Contradictions settled:** C-011 (these four uses in a 2.0 and 2.x Suitelet, and `getCurrentUser()` in a client script)
- **Issue:** [#435](https://github.com/nemchik/biome-plugin-suitescript/issues/435)

[unrunnable-entry-scripts](unrunnable-entry-scripts.md) shows NetSuite refusing all four in a new 2.1 Suitelet. A second round the same day tested `getCurrentUser()` in client scripts.

## Test

### Suitelets

Eight Suitelets, each with one use at the module scope of its `define` callback, tagged `@NApiVersion 2.0` or `2.x`. The 2.0 file for `getCurrentUser()`:

```js
/**
 * Hand check: one use at module scope.
 *
 * @NApiVersion 2.0
 * @NScriptType Suitelet
 */
define(["N/runtime"], function (runtime) {
    var early = runtime.getCurrentUser();
    return {
        onRequest: function (context) {
            context.response.write(
                "ran: " + typeof early + " promise: " + typeof Promise,
            );
        },
    };
});
```

The others differ only in the tag, the module and the line:

- `N/runtime`: `var early = runtime.envType;`
- `N/format`: `var early = format.format({ value: new Date(2026, 0, 2), type: format.Type.DATE });`
- `N/search`: `var early = search.create({ type: "customer", columns: ["entityid"] });`

The script object, the same but for the names in every case:

```xml
<suitelet scriptid="customscript_bpsev3_user_20">
  <name>bpsev3_user_20</name>
  <scriptfile>[/SuiteScripts/bpsev3/bpsev3_user_20.js]</scriptfile>
  <scriptdeployments>
    <scriptdeployment scriptid="customdeploy_bpsev3_user_20">
      <title>bpsev3_user_20</title>
      <status>TESTING</status>
      <isdeployed>T</isdeployed>
    </scriptdeployment>
  </scriptdeployments>
</suitelet>
```

Controls, deployed first: a Suitelet with only `var early = typeof record.create;` at module scope was created and ran, and one with `var early = record.create({ type: "customer" });` there was refused, in 2.1, 2.0 and 2.x alike.

### Client scripts

Three client scripts, tagged 2.0, 2.x and 2.1, that differ only in the tag and the names. The 2.0 file:

```js
/**
 * Hand check: one module or use in a client script.
 *
 * @NApiVersion 2.0
 * @NScriptType ClientScript
 */
define(["N/runtime"], function (runtime) {
    var early = typeof runtime.getCurrentUser().id;
    return {
        pageInit: function () {
            var late;
            try {
                late = typeof runtime.getCurrentUser().id;
            } catch (e) {
                late = "THROWS: " + e.name + ": " + e.message;
            }
            window.bpsev4 = window.bpsev4 || {};
            window.bpsev4.cs_user_20 = "early: " + early + "; late: " + late;
            console.log("bpsev4 cs_user_20 ran: " + window.bpsev4.cs_user_20);
        },
    };
});
```

Each has a `clientscript` object with one deployment, status Testing, on the custom record type. Controls, deployed first: the same three files with `var early = typeof runtime.getCurrentUser;`, which names the function without calling it.

## Results

### Suitelets

| Use at module scope        | 2.0                                 | 2.x                                 |
| -------------------------- | ----------------------------------- | ----------------------------------- |
| `runtime.getCurrentUser()` | created, ran: `object`              | created, ran: `object`              |
| `runtime.envType`          | created, ran: `string`              | created, ran: `string`              |
| `format.format()`          | created, ran: `string`              | created, ran: `string`              |
| `search.create()`          | refused at `CUSTOM_OBJECT_CREATION` | refused at `CUSTOM_OBJECT_CREATION` |

"Ran" gives the `typeof` of the value read at module scope. All six wrote `promise: undefined`, so they ran on the SuiteScript 2.0 engine.

Both refusals:

```text
ERROR: An error occurred during custom object creation.
Details: Fail to evaluate script: All SuiteScript API Modules are unavailable while executing your define callback.
```

### Client scripts

| Version | `runtime.getCurrentUser().id` at module scope | Control                                       |
| ------- | --------------------------------------------- | --------------------------------------------- |
| 2.0     | created, ran: `early: number; late: number`   | created, ran: `early: function; late: number` |
| 2.x     | created, ran: `early: number; late: number`   | created, ran: `early: function; late: number` |
| 2.1     | refused at `CUSTOM_OBJECT_CREATION`           | created, ran: `early: function; late: number` |

`early` is read at module scope and `late` in `pageInit`. The refusal, shortened:

```text
ERROR: An error occurred during custom object creation.
Details: Fail to evaluate script: {"type":"error.SuiteScriptError","name":"SUITESCRIPT_API_UNAVAILABLE_IN_DEFINE","message":"All SuiteScript API Modules are unavailable while executing your define callback.",...}
```

## Explanation

Three of the four uses that make NetSuite refuse a 2.1 Suitelet's script record do not in 2.0 or 2.x. They join `record.Type` and `getParameter()` ([module-scope-parameter-and-cache-2-0](module-scope-parameter-and-cache-2-0.md)). `search.create()`, like `record.create()` and `cache.getCache()`, is refused in every version.

For `getCurrentUser()` the version decides in a client script as it does in a Suitelet: 2.1 is refused, 2.0 and 2.x are not. In the browser the call at module scope then works.

Not tested: other script types, the other three uses in a 2.0 or 2.x client script, a library, a file with no `@NApiVersion`, and the 2.x files with "Execute SuiteScript 2.x Server Scripts as" set to 2.1.

## Decision

No rule was changed with this page. For [#435](https://github.com/nemchik/biome-plugin-suitescript/issues/435): `noRefusedModuleScopeCalls` reports `getCurrentUser()`, `envType` and `format.format()` as errors in 2.0 and 2.x scripts, where these Suitelets were created and ran, so those are false reports in `minimal`. For `getCurrentUser()` the same holds in the 2.0 and 2.x client scripts. That it also holds for `envType` and `format.format()` in a client script is an inference. The report on `search.create()` is right in all three versions of a Suitelet.

## Cleanup

After each round, every script record with its deployment, every file and the folder were deleted the same day, and after the second the custom record type, by posting each object's own edit form after checking its id and name, and the folder with `N/record`. A SuiteQL query afterwards found no script, deployment, file or folder with the check's prefix, and after the second round no record type. No setting was changed.
