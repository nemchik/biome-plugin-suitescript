# In a new 2.0 or 2.x Suitelet, `cache.getCache()` at module scope is refused and `getParameter()` is accepted

- **NetSuite version:** 2026.2
- **Account type:** sandbox (the preference "Execute SuiteScript 2.x Server Scripts as" was not recorded)
- **Date:** 2026-12-26
- **Method:** hand check by an agent with the maintainer's authorization in that session ([ADR 0015](../../adr/0015-agents-run-hand-checks-only-when-the-maintainer-authorizes-them.md)), not a runner probe: `project:deploy` of a disposable SDF project with SuiteCloud CLI 4.1.1, one new Suitelet record per deploy, status Testing
- **Contradictions settled:** C-011, C-019 (extends [module-scope-parameter-and-cache](module-scope-parameter-and-cache.md), which tested 2.1)
- **Issue:** #415

## Test

Four Suitelets, each with one of the two calls at the module scope of its `define` callback, tagged `@NApiVersion 2.0` or `2.x`. The 2.0 files:

```js
/**
 * Hand check for issue 415.
 *
 * @NApiVersion 2.0
 * @NScriptType Suitelet
 */
define(["N/cache"], function (cache) {
    var early = cache.getCache({
        name: "bps415",
        scope: cache.Scope.PRIVATE,
    });
    return {
        onRequest: function (context) {
            context.response.write("ran: " + typeof early);
        },
    };
});
```

```js
/**
 * Hand check for issue 415.
 *
 * @NApiVersion 2.0
 * @NScriptType Suitelet
 */
define(["N/runtime"], function (runtime) {
    var early = runtime
        .getCurrentScript()
        .getParameter({ name: "custscript_bps415_text" });
    return {
        onRequest: function (context) {
            context.response.write("ran: " + typeof early);
        },
    };
});
```

The 2.x files are the same but for `@NApiVersion 2.x`. The script records declare no parameter, so `custscript_bps415_text` does not exist on them:

```xml
<suitelet scriptid="customscript_bps415_param20">
  <name>bps415 param20</name>
  <scriptfile>[/SuiteScripts/bps415/bps415_param20.js]</scriptfile>
  <scriptdeployments>
    <scriptdeployment scriptid="customdeploy_bps415_param20">
      <title>bps415 param20</title>
      <status>TESTING</status>
      <isdeployed>T</isdeployed>
    </scriptdeployment>
  </scriptdeployments>
</suitelet>
```

## Results

| Call at module scope                | 2.0                                 | 2.x                                 |
| ----------------------------------- | ----------------------------------- | ----------------------------------- |
| `cache.getCache()`                  | refused at `CUSTOM_OBJECT_CREATION` | refused at `CUSTOM_OBJECT_CREATION` |
| `getCurrentScript().getParameter()` | deployed, script record created     | deployed, script record created     |

Both refusals:

```text
ERROR: An error occurred during custom object creation.
Details: Fail to evaluate script: All SuiteScript API Modules are unavailable while executing your define callback.
```

Both Suitelets with `getParameter()`, 2.0 and 2.x, ran when opened as an ordinary page. Each wrote `ran: object`.

## Explanation

NetSuite refuses `cache.getCache()` while it creates the record of a 2.0 or 2.x Suitelet, as it does for a 2.1 one, with the 2.0 form of the message ([unrunnable-entry-scripts](unrunnable-entry-scripts.md), sixth round). It accepts `getParameter()` there, which it refuses in a 2.1 Suitelet. `record.Type` splits the same way: refused in a 2.1 script, accepted in a 2.x one (the same page, fifth and eighth rounds). The two Suitelets that were created also run. `object` is the `typeof` of the value for a parameter that does not exist, so it shows that the call returned instead of throwing, not that a real value is read.

So a refusal seen in 2.1 for a call that Oracle gives no governance cost does not show that a 2.0 or 2.x script is refused for it.

Not tested: a parameter that exists on the script record, other script types, a client script, a library, and a file with no `@NApiVersion`.

## Decision

`noRefusedModuleScopeCalls` (#415) reports `cache.getCache()` whatever the file's version. It reports `getParameter()` as it does a `record.Type` read: in a script tagged `@NApiVersion 2.1`, and in a library whatever its tag, since a library runs on its loader's engine. In any other script `noModuleScopeInit` (`warn`) still reports the `runtime.getCurrentScript()`, as before.

## Cleanup

The two script records, their deployments, the four files and the folder were deleted the same day. A SuiteQL query afterwards found no script, deployment, file or folder with the check's prefix.
