# Does NetSuite refuse a script record whose `define` is given a named factory with no entry point?

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-23
- **Method:** hand check by an agent with the maintainer's authorization ([ADR 0015](../../adr/0015-agents-run-hand-checks-only-when-the-maintainer-authorizes-them.md)), not a runner probe: SuiteCloud CLI 4.1.1 `project:deploy` of a throwaway SDF project, one Suitelet object per deploy
- **Script type:** Suitelet
- **Contradictions settled:** none
- **Issue:** [#286](https://github.com/nemchik/biome-plugin-suitescript/issues/286)

[unrunnable-entry-scripts](unrunnable-entry-scripts.md) showed that NetSuite refuses a Suitelet whose inline `define` callback returns only `handleRequest`, with a 2.x file. This page asks whether a 2.1 file whose callback is given by name, `define([], factory)`, is refused too.

## Test

Five 2.1 Suitelets in `/SuiteScripts/bpshcft/`, each with its own `suitelet` object and one deployment in Testing status, deployed alone. Three return only `handleRequest`, which is not a Suitelet entry point.

`fn_handle`, a function declaration:

```js
/**
 * Hand check.
 *
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
function factory() {
    const handleRequest = (context) => {
        context.response.write("ran");
    };
    return { handleRequest: handleRequest };
}

define([], factory);
```

`const_handle`, a `const` that holds an arrow function:

```js
/**
 * Hand check.
 *
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
const factory = () => {
    const handleRequest = (context) => {
        context.response.write("ran");
    };
    return { handleRequest: handleRequest };
};

define([], factory);
```

`inline_handle`, the control with an inline callback:

```js
/**
 * Hand check.
 *
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([], () => {
    const handleRequest = (context) => {
        context.response.write("ran");
    };
    return { handleRequest: handleRequest };
});
```

The other two controls, `fn_on` and `const_on`, are `fn_handle` and `const_handle` with `onRequest` in place of `handleRequest`.

## Results

| Case            | Callback             | Returns         | Deploy                               |
| --------------- | -------------------- | --------------- | ------------------------------------ |
| `fn_on`         | function declaration | `onRequest`     | script record and deployment created |
| `const_on`      | `const` arrow        | `onRequest`     | script record and deployment created |
| `inline_handle` | inline arrow         | `handleRequest` | refused at custom object creation    |
| `fn_handle`     | function declaration | `handleRequest` | refused at custom object creation    |
| `const_handle`  | `const` arrow        | `handleRequest` | refused at custom object creation    |

The three refusals have the same detail: "SuiteScript 2.1 entry point scripts must implement one script type function." Each file uploaded first. `project:validate` had passed all five with 0 errors and 0 warnings.

Raw output for `fn_handle` (SDF's check marks are shown as `[ok]` and its crosses as `[x]`; the role is replaced with `<role>`):

```text
DEPLOY SUMMARY
Status: FAILED
Steps: 19/21 successful
Validation Results: 0 error(s), 0 warning(s)
SDF Errors: present
Timestamp: Dec 23, 2026, 2:14:53 PM EST
Role: <role>
Project Name: hand-check-bpshcft
------------------------------------------------------------
[ok] Step 1: PROJECT_VALIDATION
[ok] Step 2: MANIFEST_VALIDATION
[ok] Step 3: DEPLOY_FILE_VALIDATION
[ok] Step 4: CONFIGURATION_VALIDATION
[ok] Step 5: CUSTOM_OBJECT_VALIDATION
[ok] Step 6: CUSTOM_OBJECT_VALIDATION --- customscript_bpshcft_fn_handle (suitelet)
[ok] Step 7: FILE_VALIDATION
[ok] Step 8: FOLDER_VALIDATION
[ok] Step 9: TRANSLATION_IMPORT_VALIDATION
[ok] Step 10: TRANSLATION_REFERENCE_VALIDATION
[ok] Step 11: PREFERENCE_VALIDATION
[ok] Step 12: FLAG_VALIDATION
[ok] Step 13: ACP_SPECIFIC_VALIDATION
[ok] Step 14: PROJECT_ACCOUNT_VALIDATION
[ok] Step 15: ACCOUNT_SETTINGS_VALIDATION
[ok] Step 16: CUSTOM_OBJECT_ACCOUNT_VALIDATION
[ok] Step 17: CUSTOM_OBJECT_ACCOUNT_VALIDATION --- customscript_bpshcft_fn_handle (suitelet)
[x] Step 18: BEGIN_DEPLOYMENT --- hand-check-bpshcft
[ok] Step 19: FILE_UPLOAD --- ~/FileCabinet/SuiteScripts/bpshcft/bpshcft_fn_handle.js
[x] Step 20: CUSTOM_OBJECT_CREATION --- customscript_bpshcft_fn_handle (suitelet)
[ok] Step 21: CIRCULAR_DEPENDENCY_VALIDATION
ERROR: An error occurred during custom object creation.
Details: SuiteScript 2.1 entry point scripts must implement one script type function.
File: ~/Objects/customscript_bpshcft_fn_handle.xml
Object: customscript_bpshcft_fn_handle (suitelet)
```

Raw output for its control, `fn_on`:

```text
DEPLOY SUMMARY
Status: SUCCESS
Steps: 21/21 successful
Validation Results: 0 error(s), 0 warning(s)
SDF Errors: none
Timestamp: Dec 23, 2026, 2:06:44 PM EST
Role: <role>
Project Name: hand-check-bpshcft
------------------------------------------------------------
[ok] Step 1: PROJECT_VALIDATION
[ok] Step 2: MANIFEST_VALIDATION
[ok] Step 3: DEPLOY_FILE_VALIDATION
[ok] Step 4: CONFIGURATION_VALIDATION
[ok] Step 5: CUSTOM_OBJECT_VALIDATION
[ok] Step 6: CUSTOM_OBJECT_VALIDATION --- customscript_bpshcft_fn_on (suitelet)
[ok] Step 7: FILE_VALIDATION
[ok] Step 8: FOLDER_VALIDATION
[ok] Step 9: TRANSLATION_IMPORT_VALIDATION
[ok] Step 10: TRANSLATION_REFERENCE_VALIDATION
[ok] Step 11: PREFERENCE_VALIDATION
[ok] Step 12: FLAG_VALIDATION
[ok] Step 13: ACP_SPECIFIC_VALIDATION
[ok] Step 14: PROJECT_ACCOUNT_VALIDATION
[ok] Step 15: ACCOUNT_SETTINGS_VALIDATION
[ok] Step 16: CUSTOM_OBJECT_ACCOUNT_VALIDATION
[ok] Step 17: CUSTOM_OBJECT_ACCOUNT_VALIDATION --- customscript_bpshcft_fn_on (suitelet)
[ok] Step 18: BEGIN_DEPLOYMENT --- hand-check-bpshcft
[ok] Step 19: FILE_UPLOAD --- ~/FileCabinet/SuiteScripts/bpshcft/bpshcft_fn_on.js
[ok] Step 20: CUSTOM_OBJECT_CREATION --- customscript_bpshcft_fn_on (suitelet)
[ok] Step 21: CUSTOM_OBJECT_CREATION --- customscript_bpshcft_fn_on.customdeploy_bpshcft_fn_on (scriptdeployment)
```

The first deploys of `fn_handle` and `const_handle` were cut off by a local time limit before they uploaded anything; the results are from the second ones. The two controls that deployed were not run: the browser stopped responding.

## Explanation

NetSuite follows the name. The likely reason (inferred from these results) is that it evaluates `define` when it creates the record and looks at what the callback returns. The refusal is the same whether the callback is a function declaration, a `const` arrow function or inline. The `onRequest` controls show that a named callback is not itself the problem.

Tested: a Suitelet, version 2.1, an empty dependency array, a callback declared at the top level of the file and never assigned again. Not tested: other script types and versions, a `let` or `var`, a `const` that holds a `function` expression, and a callback that is imported or built by a call.

## Decision

A named factory in these two forms that returns no entry point makes a 2.1 Suitelet unrunnable, so [ADR 0016](../../adr/0016-minimal-reports-only-verified-unrunnable-files.md) allows `minimal` to report it. No rule changes here: `noInvalidEntryPoints` already reports it, and whether `requireEntryPoint` does too is the maintainer's decision. The comments and pages of both rules now cite this page.

## Cleanup

Created in the sandbox: the script records `customscript_bpshcft_fn_on` and `customscript_bpshcft_const_on` with one deployment each, and five files in `/SuiteScripts/bpshcft/`. The refused cases left only their files. No setting was changed.

On 2026-12-23 an agent, with the maintainer's approval, deleted everything through the NetSuite UI: the two Suitelet deployments, then their script records, then the five files, then the `/SuiteScripts/bpshcft/` folder, which the toolsets of [custom-tool-modules](custom-tool-modules.md) had also used. A SuiteQL query afterwards on `script`, `scriptdeployment`, `file` and `mediaitemfolder` found nothing with `bpshcft` in its script id or name.
