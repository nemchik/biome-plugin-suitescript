# `getParameter()` and `cache.getCache()` at module scope

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-25
- **Method:** hand check by an agent with the maintainer's authorization in that session ([ADR 0015](../../adr/0015-agents-run-hand-checks-only-when-the-maintainer-authorizes-them.md)), not a runner probe: `project:deploy` of disposable SDF projects with SuiteCloud CLI 4.1.1, status Testing, each Suitelet opened with a same-origin GET from the logged-in browser session (step 4, a later hand check on the same day with its own authorization: as an ordinary page)
- **Contradictions settled:** C-011, C-019 (extends [unrunnable-entry-scripts](unrunnable-entry-scripts.md))
- **Issue:** none

## Test

2.1 Suitelets, in four steps.

**Step 1: new record, call at module scope ("eager").** Each of these files was deployed with its script record, one project at a time. The third is the control: `getCurrentUser()` was refused before.

```js
/**
 * Hand check for suitescript-verify, delete me.
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/runtime"], (runtime) => {
    const early = runtime
        .getCurrentScript()
        .getParameter({ name: "custscript_ssv_d6_text" });
    return {
        onRequest(context) {
            let out;
            try {
                out = {
                    atModuleScope: early,
                    inTheHandler: runtime
                        .getCurrentScript()
                        .getParameter({ name: "custscript_ssv_d6_text" }),
                };
            } catch (e) {
                out = { error: e.name + ": " + e.message };
            }
            context.response.write(JSON.stringify(out));
        },
    };
});
```

```js
/**
 * Hand check for suitescript-verify, delete me.
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/cache"], (cache) => {
    const store = cache.getCache({
        name: "ssv_d6",
        scope: cache.Scope.PRIVATE,
    });
    return {
        onRequest(context) {
            let out;
            try {
                store.put({ key: "k", value: "v1", ttl: 300 });
                const got = store.get({ key: "k" });
                store.remove({ key: "k" });
                out = {
                    typeofStore: typeof store,
                    got,
                    afterRemove: String(store.get({ key: "k" })),
                };
            } catch (e) {
                out = { error: e.name + ": " + e.message };
            }
            context.response.write(JSON.stringify(out));
        },
    };
});
```

```js
/**
 * Hand check for suitescript-verify, delete me.
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/runtime"], (runtime) => {
    const early = runtime.getCurrentUser().id;
    return {
        onRequest(context) {
            let out;
            try {
                out = { early: typeof early };
            } catch (e) {
                out = { error: e.name + ": " + e.message };
            }
            context.response.write(JSON.stringify(out));
        },
    };
});
```

**Step 2: new record, call in the entry point ("lazy").** The first two script records were deployed again, with these files:

```js
/**
 * Hand check for suitescript-verify, delete me.
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/runtime"], (runtime) => {
    const early = "lazy file";
    return {
        onRequest(context) {
            let out;
            try {
                out = {
                    atModuleScope: early,
                    inTheHandler: runtime
                        .getCurrentScript()
                        .getParameter({ name: "custscript_ssv_d6_text" }),
                };
            } catch (e) {
                out = { error: e.name + ": " + e.message };
            }
            context.response.write(JSON.stringify(out));
        },
    };
});
```

```js
/**
 * Hand check for suitescript-verify, delete me.
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/cache"], (cache) => {
    let store;
    return {
        onRequest(context) {
            let out;
            try {
                store = cache.getCache({
                    name: "ssv_d6",
                    scope: cache.Scope.PRIVATE,
                });
                store.put({ key: "k", value: "v1", ttl: 300 });
                const got = store.get({ key: "k" });
                store.remove({ key: "k" });
                out = {
                    file: "lazy",
                    typeofStore: typeof store,
                    got,
                    afterRemove: String(store.get({ key: "k" })),
                };
            } catch (e) {
                out = { error: e.name + ": " + e.message };
            }
            context.response.write(JSON.stringify(out));
        },
    };
});
```

**Step 3: eager file over an existing record.** The two eager files of step 1 were uploaded over the lazy ones, by a project with files and no objects. Each Suitelet was then opened twice.

The script record with the parameter (the others have the same shape, without the parameter):

```xml
<suitelet scriptid="customscript_ssv_d56_param">
  <isinactive>F</isinactive>
  <name>ssv hand check param, delete me</name>
  <notifyowner>F</notifyowner>
  <scriptfile>[/SuiteScripts/ssv_d56/ssv_d56_param.js]</scriptfile>
  <scriptcustomfields>
    <scriptcustomfield scriptid="custscript_ssv_d6_text">
      <accesslevel>2</accesslevel>
      <displaytype>NORMAL</displaytype>
      <fieldtype>TEXT</fieldtype>
      <label>ssv d6 text</label>
      <storevalue>T</storevalue>
    </scriptcustomfield>
  </scriptcustomfields>
  <scriptdeployments>
    <scriptdeployment scriptid="customdeploy_ssv_d56_param">
      <allroles>F</allroles>
      <isdeployed>T</isdeployed>
      <loglevel>DEBUG</loglevel>
      <status>TESTING</status>
      <title>suitescript-verify hand check, delete me</title>
      <custscript_ssv_d6_text>set on the deployment</custscript_ssv_d6_text>
    </scriptdeployment>
  </scriptdeployments>
</suitelet>
```

**Step 4: new record, two skill samples with the call moved into a function.** Steps 1 to 3 used small test files. These are whole samples: the SAFE guide's performance timing for a Suitelet and the OWASP skill's CSRF token, each corrected so that the call runs from the entry point. Each was deployed with a new script record (status Testing, `allroles` F, `isonline` F).

```js
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/runtime", "N/log"], (runtime, log) => {
    const isPerfEnabled = () =>
        runtime.getCurrentScript().getParameter({
            name: "custscript_perf_timing",
        });

    const _logPerf = (entry, startTime) => {
        if (!isPerfEnabled()) return;
        log.audit(
            "PERF_TIMING",
            JSON.stringify({
                script: runtime.getCurrentScript().id,
                deploy: runtime.getCurrentScript().deploymentId,
                entry,
                duration_ms: Date.now() - startTime,
                remaining_units: runtime.getCurrentScript().getRemainingUsage(),
                context: runtime.executionContext.toString(),
            }),
        );
    };

    const onRequest = (context) => {
        const _start = Date.now();
        try {
            // ... business logic (GET/POST routing, form building, etc.) ...
        } finally {
            _logPerf("onRequest", _start);
        }
    };

    return { onRequest };
});
```

```js
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/cache", "N/crypto/random", "N/runtime", "N/error"], (
    cache,
    random,
    runtime,
    error,
) => {
    // Call getCache() from an entry point, not at module scope
    const getCsrfCache = () =>
        cache.getCache({ name: "csrf_tokens", scope: cache.Scope.PRIVATE });

    const generateCsrfToken = () => {
        const token = random.generateUUID().replace(/-/g, "");
        getCsrfCache().put({ key: token, value: "valid", ttl: 1800 });
        return token;
    };

    const validateCsrfToken = (token) => {
        if (!token || getCsrfCache().get({ key: token }) !== "valid") {
            throw error.create({
                name: "CSRF_INVALID",
                message: "Invalid or expired CSRF token.",
            });
        }
        getCsrfCache().remove({ key: token }); // Single-use
    };

    const escapeHtml = (s) =>
        String(s)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#x27;");

    const onRequest = (context) => {
        if (context.request.method === "GET") {
            const token = generateCsrfToken();
            context.response.write(`<form method="POST">
                <input type="hidden" name="csrf_token" value="${escapeHtml(token)}">
                <input name="action" value="delete">
                <button>Submit</button>
            </form>`);
        }
        if (context.request.method === "POST") {
            validateCsrfToken(context.request.parameters.csrf_token);
            performAction(context.request.parameters.action);
        }
    };
    return { onRequest };
});
```

The first record has a checkbox parameter, `custscript_perf_timing`, set to `T` on the deployment.

## Results

**Step 1:** all three were refused. `FILE_UPLOAD` passed and `CUSTOM_OBJECT_CREATION` failed:

```text
ERROR: An error occurred during custom object creation.
Details: Fail to evaluate script: {"type":"error.SuiteScriptError","name":"SUITESCRIPT_API_UNAVAILABLE_IN_DEFINE","message":"All SuiteScript API Modules are unavailable while executing your define callback.", ...}
```

| File                         | Where the stack points                        |
| ---------------------------- | --------------------------------------------- |
| `getParameter()`             | `/SuiteScripts/ssv_d56/ssv_d56_param.js:7:46` |
| `cache.getCache()`           | `/SuiteScripts/ssv_d56/ssv_d56_cache.js:7:25` |
| `getCurrentUser()` (control) | `/SuiteScripts/ssv_d56/ssv_d56_user.js:7:19`  |

**Step 2:** both records were created and both Suitelets ran. The parameter was `set on the deployment`. The cache returned `v1` after `put`, and `null` after `remove`.

**Step 3:** the upload was accepted, and both Suitelets ran both times. `atModuleScope` was `set on the deployment`, the same as `inTheHandler`. The store made at module scope returned `v1` after `put`, and the key was removed.

The values of steps 2 and 3 are as the agent recorded them; the raw responses were not kept.

**Step 4:** both script records were created, the first with its parameter.

- **Performance timing**, parameter on: an empty page, and a `PERF_TIMING` audit entry in the script's log. Its keys were `script`, `deploy`, `entry` (`onRequest`), `duration_ms` (0 and 3 in two runs), `remaining_units` (1000) and `context` (`SUITELET`).
- **CSRF token**: the GET returned the form, with a hidden field that held 32 hexadecimal characters. The form was not submitted.

## Explanation

NetSuite runs the `define` callback when it creates a script record, with the API unavailable, and refuses the record when one of these calls runs there. In the first file, column 46 of line 7 is `getParameter`; `runtime.getCurrentScript()` starts at column 19. So the refused call is `getParameter()`, which agrees with [unrunnable-entry-scripts](unrunnable-entry-scripts.md), where `getCurrentScript().id` was accepted. In the second, column 25 is `getCache`.

Once the record exists the same file is accepted and runs, and both calls work at module scope. By inference from steps 1 and 3, not tested: such a call added to a script that is already deployed shows no error in that account, and fails when the script is first deployed to another one.

Two skill samples make these calls at module scope: the SAFE guide's performance-timing appendix (`getCurrentScript().getParameter()`) and the OWASP skill's rate limit (`cache.getCache()`). SAFE pitfall 129 is right that they make a deployment fail when it creates the script record, and wrong that they always do.

Step 4 shows that these two whole samples deploy as new script records and answer a GET once the call is in a function that the entry point calls.

Not tested in step 4: the timing sample with the parameter off, and the CSRF sample's token check, since the form was not submitted (`performAction` is not defined in the sample).

Not tested: the module-scope value of a parameter in a script with two deployments that set it differently, any script type but a Suitelet (the samples include a User Event script and a RESTlet), and a library.

## Decision

C-011 and C-019 now cover both calls. No rule changed what it reports with this page. `noModuleScopeInit` (`warn`) reported both files, the first for its `runtime.getCurrentScript()`. `noRefusedModuleScopeCalls` and `noModuleScopeApiCalls` (`error`) reported neither.

Updated in #415: a new 2.0 or 2.x Suitelet is refused for `cache.getCache()` and not for `getParameter()` ([module-scope-parameter-and-cache-2-0](module-scope-parameter-and-cache-2-0.md)). `noRefusedModuleScopeCalls` now reports both calls where they always run, `getParameter()` only in a script tagged 2.1 or a library. Script types other than a Suitelet, and libraries, are inferred from the same mechanism, not tested. `noModuleScopeInit` stays quiet on what that rule reports and on the `getCurrentScript()` of a reported `getParameter()`.

## Cleanup

The refused deploys left only their files. Everything the two hand checks of that day made was deleted: four deployments, three script records with the parameter, four files and the folder. SuiteQL queries afterwards found none left. The other Suitelet is in [suitelet-runasrole-current-user](suitelet-runasrole-current-user.md).

Step 4's two deployments, two script records (one with the parameter) and two files were deleted with the rest of that page's second check. SuiteQL queries afterwards found none left.
