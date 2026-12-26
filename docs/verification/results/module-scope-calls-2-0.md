# In a new 2.0 or 2.x Suitelet, `search.create()` at module scope is refused, and `getCurrentUser()`, `envType` and `format.format()` are accepted

- **NetSuite version:** 2026.2
- **Account type:** sandbox ("Execute SuiteScript 2.x Server Scripts as" 2.0, "Execute SuiteScript 2.0 Server Scripts as 2.1" unchecked; read before and after, not changed)
- **Date:** 2026-12-26
- **Method:** hand check by an agent with the maintainer's authorization in that session ([ADR 0015](../../adr/0015-agents-run-hand-checks-only-when-the-maintainer-authorizes-them.md)), not a runner probe: `project:deploy` of a disposable SDF project with SuiteCloud CLI 4.1.1, one new script record per deploy, status Testing; each Suitelet that was created was then opened with a same-origin request in the logged-in browser
- **Script type:** Suitelet
- **Contradictions settled:** C-011 (these four uses in 2.0 and 2.x)
- **Issue:** [#435](https://github.com/nemchik/biome-plugin-suitescript/issues/435)

[unrunnable-entry-scripts](unrunnable-entry-scripts.md) shows NetSuite refusing all four in a new 2.1 Suitelet.

## Test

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

## Results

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

## Explanation

Three of the four uses that make NetSuite refuse a 2.1 script record do not in 2.0 or 2.x. They join `record.Type` and `getParameter()` ([module-scope-parameter-and-cache-2-0](module-scope-parameter-and-cache-2-0.md)). `search.create()`, like `record.create()` and `cache.getCache()`, is refused in every version.

Not tested: other script types, a client script, a library, a file with no `@NApiVersion`, and the 2.x files with "Execute SuiteScript 2.x Server Scripts as" set to 2.1.

## Decision

No rule was changed with this page. For [#435](https://github.com/nemchik/biome-plugin-suitescript/issues/435): `noRefusedModuleScopeCalls` reports `getCurrentUser()`, `envType` and `format.format()` as errors in 2.0 and 2.x scripts, where these Suitelets were created and ran, so those are false reports in `minimal`. The report on `search.create()` is right in all three versions.

## Cleanup

Every script record with its deployment, every file and the folder were deleted the same day, by posting each object's own edit form after checking its id and name, and the folder with `N/record`. A SuiteQL query afterwards found no script, deployment, file or folder with the check's prefix. No setting was changed.
