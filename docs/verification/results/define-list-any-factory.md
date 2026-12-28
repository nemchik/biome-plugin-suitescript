# NetSuite loads the modules in a `define` list whatever the factory is

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-26
- **Method:** hand check by an agent with the maintainer's authorization ([ADR 0015](../../adr/0015-agents-run-hand-checks-only-when-the-maintainer-authorizes-them.md)), not a runner probe: SuiteCloud CLI `project:deploy` of a throwaway SDF project, one Suitelet object per deploy
- **Script type:** Suitelet
- **Contradictions settled:** none
- **Issue:** [#421](https://github.com/nemchik/biome-plugin-suitescript/issues/421)

[unrunnable-entry-scripts](unrunnable-entry-scripts.md) and [suitescript-2-1-only-modules](suitescript-2-1-only-modules.md) showed that NetSuite refuses a Suitelet whose `define` lists a module it cannot load, with an inline factory. This page asks whether the refusal depends on how the factory is written.

## Test

Six Suitelets in `/SuiteScripts/bps421/`, each with its own `suitelet` object and one deployment in Testing status, deployed alone. Each gives an `onRequest`, so the listed module is the only thing wrong. Five are 2.1 files that list `N/notReal`, which does not exist.

`inline`, the control with an inline factory:

```js
/**
 * Hand check for issue 421.
 *
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/notReal"], function (dependency) {
    return {
        onRequest: function (context) {
            context.response.write("ran");
        },
    };
});
```

`named`, a factory given by its name:

```js
/**
 * Hand check for issue 421.
 *
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
function factory(dependency) {
    return {
        onRequest: function (context) {
            context.response.write("ran");
        },
    };
}

define(["N/notReal"], factory);
```

`wrapped`, a factory that a call returns:

```js
/**
 * Hand check for issue 421.
 *
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
function factory(dependency) {
    return {
        onRequest: function (context) {
            context.response.write("ran");
        },
    };
}

function wrap(callback) {
    return callback;
}

define(["N/notReal"], wrap(factory));
```

`paren`, a factory in parentheses (shown as plain text, because this repository's formatter removes them from JavaScript):

```text
/**
 * Hand check for issue 421.
 *
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/notReal"], (function (dependency) {
    return {
        onRequest: function (context) {
            context.response.write("ran");
        },
    };
}));
```

`object`, an object in place of a function:

```js
/**
 * Hand check for issue 421.
 *
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/notReal"], {
    onRequest: function (context) {
        context.response.write("ran");
    },
});
```

`llm20`, a 2.0 file that lists `N/llm`, a 2.1-only module, with a factory given by its name:

```js
/**
 * Hand check for issue 421.
 *
 * @NApiVersion 2.0
 * @NScriptType Suitelet
 */
function factory(dependency) {
    return {
        onRequest: function (context) {
            context.response.write("ran");
        },
    };
}

define(["N/llm"], factory);
```

The object of `named`. The other five differ only in the names:

```xml
<suitelet scriptid="customscript_bps421_named">
  <name>bps421 named</name>
  <scriptfile>[/SuiteScripts/bps421/bps421_named.js]</scriptfile>
  <scriptdeployments>
    <scriptdeployment scriptid="customdeploy_bps421_named">
      <title>bps421 named</title>
      <status>TESTING</status>
      <isdeployed>T</isdeployed>
    </scriptdeployment>
  </scriptdeployments>
</suitelet>
```

## Results

| Case      | Version | Module      | Factory         | Deploy                            |
| --------- | ------- | ----------- | --------------- | --------------------------------- |
| `inline`  | 2.1     | `N/notReal` | inline function | refused at custom object creation |
| `named`   | 2.1     | `N/notReal` | given by name   | refused at custom object creation |
| `wrapped` | 2.1     | `N/notReal` | built by a call | refused at custom object creation |
| `paren`   | 2.1     | `N/notReal` | in parentheses  | refused at custom object creation |
| `object`  | 2.1     | `N/notReal` | object          | refused at custom object creation |
| `llm20`   | 2.0     | `N/llm`     | given by name   | refused at custom object creation |

Each file uploaded first, and validation found no errors. The five 2.1 refusals have the same detail, `MODULE_DOES_NOT_EXIST` with "Module does not exist: N/notReal.js". The 2.0 one is `MODULE_DOES_NOT_EXIST` too, made of Rhino objects, with "Module does not exist: /SS_SCRIPT_FOR_METADATA.js".

Raw output for `named` (SDF's check marks are shown as `[ok]` and its crosses as `[x]`; the account lines are left out and the role is replaced with `<role>`):

```text
DEPLOY SUMMARY
Status: FAILED
Steps: 19/21 successful
Validation Results: 0 error(s), 0 warning(s)
SDF Errors: present
Timestamp: Dec 26, 2026, 10:41:01 AM EST
Role: <role>
Project Name: hand-check-bps421
------------------------------------------------------------
[ok] Step 1: PROJECT_VALIDATION
[ok] Step 2: MANIFEST_VALIDATION
[ok] Step 3: DEPLOY_FILE_VALIDATION
[ok] Step 4: CONFIGURATION_VALIDATION
[ok] Step 5: CUSTOM_OBJECT_VALIDATION
[ok] Step 6: CUSTOM_OBJECT_VALIDATION --- customscript_bps421_named (suitelet)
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
[ok] Step 17: CUSTOM_OBJECT_ACCOUNT_VALIDATION --- customscript_bps421_named (suitelet)
[x] Step 18: BEGIN_DEPLOYMENT --- hand-check-bps421
[ok] Step 19: FILE_UPLOAD --- ~/FileCabinet/SuiteScripts/bps421/bps421_named.js
[x] Step 20: CUSTOM_OBJECT_CREATION --- customscript_bps421_named (suitelet)
[ok] Step 21: CIRCULAR_DEPENDENCY_VALIDATION
ERROR: An error occurred during custom object creation.
Details: Fail to evaluate script: {"type":"error.SuiteScriptModuleLoaderError","name":"MODULE_DOES_NOT_EXIST","message":"Module does not exist: N/notReal.js","stack":[]}
File: ~/Objects/customscript_bps421_named.xml
Object: customscript_bps421_named (suitelet)
```

Raw output for `llm20`:

```text
DEPLOY SUMMARY
Status: FAILED
Steps: 19/21 successful
Validation Results: 0 error(s), 1 warning(s)
SDF Errors: present
Timestamp: Dec 26, 2026, 10:43:43 AM EST
Role: <role>
Project Name: hand-check-bps421
------------------------------------------------------------
[ok] Step 1: PROJECT_VALIDATION
[ok] Step 2: MANIFEST_VALIDATION
[ok] Step 3: DEPLOY_FILE_VALIDATION
[ok] Step 4: CONFIGURATION_VALIDATION
[ok] Step 5: CUSTOM_OBJECT_VALIDATION
[ok] Step 6: CUSTOM_OBJECT_VALIDATION --- customscript_bps421_llm20 (suitelet)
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
[ok] Step 17: CUSTOM_OBJECT_ACCOUNT_VALIDATION --- customscript_bps421_llm20 (suitelet)
[x] Step 18: BEGIN_DEPLOYMENT --- hand-check-bps421
[ok] Step 19: FILE_UPLOAD --- ~/FileCabinet/SuiteScripts/bps421/bps421_llm20.js
[x] Step 20: CUSTOM_OBJECT_CREATION --- customscript_bps421_llm20 (suitelet)
[ok] Step 21: CIRCULAR_DEPENDENCY_VALIDATION

Issues by file:
1. ~/Objects/customscript_bps421_llm20.xml (0 error(s), 1 warning(s))
  - WARNING: The project contains SuiteScript 2.0 script files. These scripts will stop working in NetSuite 2028.2. To ensure compatibility, convert these scripts to SuiteScript 2.1 as soon as possible.
ERROR: An error occurred during custom object creation.
Details: Fail to evaluate script: {"type":"error.SuiteScriptModuleLoaderError","name":"{stack=[Ljava.lang.Object;@284e4ca6, toJSON=org.mozilla.javascript.InterpretedFunction@64602047, name=MODULE_DOES_NOT_EXIST, toString=org.mozilla.javascript.InterpretedFunction@168d3033, id=, message=Module does not exist: /SS_SCRIPT_FOR_METADATA.js, TYPE=error.SuiteScriptModuleLoaderError}","message":"","stack":[]}
File: ~/Objects/customscript_bps421_llm20.xml
Object: customscript_bps421_llm20 (suitelet)
```

## Explanation

A module that NetSuite cannot load stops the script record, whichever way the factory is written. The likely reason (inferred from these results) is that NetSuite loads the list before it uses the factory. The 2.0 refusal has the same Rhino error as an inline factory's in [suitescript-2-1-only-modules](suitescript-2-1-only-modules.md).

Two cases are inferred from this mechanism ([ADR 0016](../../adr/0016-minimal-reports-only-verified-unrunnable-files.md), "one mechanism covers every case it reaches"):

- **A UMD wrapper**, `define(["N/x"], factory)` where `factory` is the wrapper's own parameter. The list does not depend on what the parameter holds, and it is loaded when that `define` runs. That it runs was seen in a RESTlet and a library it loads: there `define.amd` is truthy, so a UMD wrapper takes its AMD branch ([umd-define-amd](umd-define-amd.md)).
- **A custom tool** that lists `N/llm` or `N/sftp`. [custom-tool-modules](custom-tool-modules.md) shows a call of such a tool failing while NetSuite loads its modules, with an inline factory. The two were not tested together.

Tested: a Suitelet, with one module in a list written in the `define` call; under 2.0 only a factory given by name. Not tested: a library, another script type, a 2.x file, a `define` with a module id, and a last argument that is neither a function nor an object (a string, a number). A list held in a variable was tested later: [define-list-in-variable](define-list-in-variable.md).

## Decision

`noUnknownModuleDependency`, `noSuiteScript21OnlyDependency`, `noWrongScriptTypeModules` and `noUnsupportedModuleInCustomTool` read an array written in the `define` call whatever the factory is. So do `noUnknownModules` and `noSuiteScript21OnlyModule`, which report the same modules where the first two do not. The maintainer decided that the custom tool rule counts these factories too, marked as inferred. A list held in a variable is still read only beside an inline factory, and nothing is reported when the last argument is a literal that is no factory.

## Cleanup

The refused deploys left six files, `bps421_inline.js`, `bps421_named.js`, `bps421_wrapped.js`, `bps421_paren.js`, `bps421_object.js` and `bps421_llm20.js`, and their folder `/SuiteScripts/bps421/`. No script record or deployment was created, and no setting was changed.

On 2026-12-26 an agent, with the maintainer's approval, deleted the six files, each through its own edit page's Delete, and then the empty `/SuiteScripts/bps421/` folder. A SuiteQL query afterwards on `script`, `scriptdeployment`, `file` and `mediaitemfolder` found nothing with `bps421` in its script id or name.
