# In a 2.1 Suitelet with a factory given by name, NetSuite treats a `define` module list held in a variable like an inline one: a missing module and `search.create()` at module scope are refused

- **NetSuite version:** 2026.2
- **Account type:** sandbox (the "Execute SuiteScript 2.x Server Scripts as" preferences were not read in this check)
- **Date:** 2026-12-27
- **Method:** hand check by an agent with the maintainer's authorization in that session ([ADR 0015](../../adr/0015-agents-run-hand-checks-only-when-the-maintainer-authorizes-them.md)), not a runner probe: `project:deploy` of a disposable SDF project with SuiteCloud CLI 4.1.1. SDF stops creating objects at the first one that fails, so the same project was deployed again after each refusal, without the script that was refused, until the rest deployed
- **Script type:** Suitelet
- **Contradictions settled:** none
- **Issue:** none

[define-list-any-factory](define-list-any-factory.md) and [named-factory-module-scope](named-factory-module-scope.md) used a list written in the `define` call. This page asks whether the refusals they show stay when the list is in a variable.

## Test

2.1 Suitelets with a factory given by name. The list in a `const`, with a module that does not exist:

```js
/**
 * Hand check: the module list of a define call in a variable.
 *
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
const deps = ["N/notReal"];

const main = (loaded) => {
    const early = typeof loaded;
    return {
        onRequest(context) {
            context.response.write(
                "ran: " + typeof early + " " + String(early),
            );
        },
    };
};

define(deps, main);
```

With `search.create()` at module scope:

```js
/**
 * Hand check: the module list of a define call in a variable.
 *
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
const deps = ["N/search"];

const main = (loaded) => {
    const early = loaded.create({ type: "customer" });
    return {
        onRequest(context) {
            context.response.write(
                "ran: " + typeof early + " " + String(early),
            );
        },
    };
};

define(deps, main);
```

Each was also written with `let deps` and `var deps`, and with the list in the `define` call. The accepted controls have a list in a `const`, a `let` or a `var` and only `const early = typeof loaded.create;` at module scope.

## Results

| Module list      | `N/notReal` in the list          |
| ---------------- | -------------------------------- |
| `const`          | refused, `MODULE_DOES_NOT_EXIST` |
| `let`            | refused, `MODULE_DOES_NOT_EXIST` |
| `var`            | refused, `MODULE_DOES_NOT_EXIST` |
| inline (control) | refused, `MODULE_DOES_NOT_EXIST` |

| Module list      | `search.create()` at module scope                |
| ---------------- | ------------------------------------------------ |
| `const`          | refused, `SUITESCRIPT_API_UNAVAILABLE_IN_DEFINE` |
| `let`            | refused, `SUITESCRIPT_API_UNAVAILABLE_IN_DEFINE` |
| `var`            | refused, `SUITESCRIPT_API_UNAVAILABLE_IN_DEFINE` |
| inline (control) | refused, `SUITESCRIPT_API_UNAVAILABLE_IN_DEFINE` |

The three controls were created. The refusals came at `CUSTOM_OBJECT_CREATION`:

```text
Details: Fail to evaluate script: {"type":"error.SuiteScriptModuleLoaderError","name":"MODULE_DOES_NOT_EXIST","message":"Module does not exist: N/notReal.js","stack":[]}
Details: Fail to evaluate script: {"type":"error.SuiteScriptError","name":"SUITESCRIPT_API_UNAVAILABLE_IN_DEFINE","message":"All SuiteScript API Modules are unavailable while executing your define callback.",...}
```

Opened from a logged-in browser, all three controls answered `ran: string function`: the Suitelet ran, and `loaded.create` was a function, as in `N/search`.

## Explanation

The likely reason, inferred, is that NetSuite runs the file, so `define` gets the same array either way. The module list in a `const`, a `let` or a `var` fails with the same errors as the inline list.

Not tested: a list that is changed after it is declared, built by a call or imported, other script types, 2.0 and 2.x, and a list in a variable with an inline factory.

## Decision

No rule was changed with this page. For a 2.1 Suitelet, a missing module in a list held in a variable, and `search.create()` at the module scope of its factory, make the file unrunnable, so [ADR 0016](../../adr/0016-minimal-reports-only-verified-unrunnable-files.md) allows `minimal` to report them. Whether a rule follows the name of the list to its array is the maintainer's decision.

## Cleanup

The script records, deployments, files and record types were deleted, and a SuiteQL query found none of them.
