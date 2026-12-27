# In a 2.1 Suitelet, `search.create()` at the module scope of a `define` callback given by name is refused

- **NetSuite version:** 2026.2
- **Account type:** sandbox (the "Execute SuiteScript 2.x Server Scripts as" preferences were not read in this check)
- **Date:** 2026-12-26
- **Method:** hand check by an agent with the maintainer's authorization in that session ([ADR 0015](../../adr/0015-agents-run-hand-checks-only-when-the-maintainer-authorizes-them.md)), not a runner probe: `project:deploy` of a disposable SDF project with SuiteCloud CLI 4.1.1; each file with the call at module scope alone in its deploy, the others together; each Suitelet that was created was opened once with a same-origin request in the logged-in browser
- **Script type:** Suitelet
- **Contradictions settled:** C-011 (a callback given by name)
- **Issue:** none

[unrunnable-entry-scripts](unrunnable-entry-scripts.md) shows NetSuite refusing a 2.1 Suitelet with `search.create()` at the module scope of an inline `define` callback, and [named-factory-entry-scripts](named-factory-entry-scripts.md) shows it following a callback given by name to its entry points. This page asks whether the refusal reaches a named callback too, and whether calls inside its entry point behave as they do in an inline one.

## Test

### At module scope

A function declaration, after the `define`:

```js
/**
 * Hand check: a define callback passed by name.
 *
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/search"], main);

function main(search) {
    const early = search.create({ type: "customer" });
    return {
        onRequest(context) {
            context.response.write("ran: " + typeof early);
        },
    };
}
```

A `const` that holds an arrow function, before the `define`:

```js
/**
 * Hand check: a define callback passed by name.
 *
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
const main = (search) => {
    const early = search.create({ type: "customer" });
    return {
        onRequest(context) {
            context.response.write("ran: " + typeof early);
        },
    };
};

define(["N/search"], main);
```

The third is the second with `const main = function (search) {`. The controls are the same three files with `const early = typeof search.create;` and `"ran: " + early`.

### Inside the entry point

Three Suitelets that differ only in how the callback is given: inline, a function declaration and a `const` arrow function. The one with a declaration:

```js
/**
 * Hand check: calls through the parameters of a define callback.
 *
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/https", "N/query"], main);

function main(https, query) {
    const attempt = async (fn) => {
        try {
            const r = await fn();
            return "returned " + typeof r;
        } catch (e) {
            return "THROWS: " + e.name + ": " + e.message;
        }
    };
    const onRequest = async (context) => {
        const customers = query.create({ type: "customer" });
        const CASES = {
            "requestSuitelet.promise, no scriptId or deploymentId": () =>
                https.requestSuitelet.promise({ headers: {} }),
            "createColumn, fieldId (control)": () =>
                customers.createColumn({ fieldId: "entityid" }),
            "createColumn, formula and type (control)": () =>
                customers.createColumn({
                    formula: "1",
                    type: query.ReturnType.INTEGER,
                }),
            "createColumn, formula without type": () =>
                customers.createColumn({ fieldId: "a", formula: "b" }),
            "autoJoin().createColumn, formula without type": () =>
                customers
                    .autoJoin({ fieldId: "salesrep" })
                    .createColumn({ fieldId: "a", formula: "b" }),
            "createColumn, no fieldId or formula": () =>
                customers.createColumn({ label: "A" }),
        };
        const out = {};
        for (const name of Object.keys(CASES))
            out[name] = await attempt(CASES[name]);
        context.response.write(JSON.stringify(out));
    };
    return { onRequest };
}
```

## Results

| Callback given as           | `search.create()` at module scope   | `typeof search.create` there (control) |
| --------------------------- | ----------------------------------- | -------------------------------------- |
| function declaration        | refused at `CUSTOM_OBJECT_CREATION` | created, ran: `function`               |
| `const` arrow function      | refused at `CUSTOM_OBJECT_CREATION` | created, ran: `function`               |
| `const` function expression | refused at `CUSTOM_OBJECT_CREATION` | created, ran: `function`               |

The refusal, shortened; the stack of each names `main`:

```text
ERROR: An error occurred during custom object creation.
Details: Fail to evaluate script: {"type":"error.SuiteScriptError","name":"SUITESCRIPT_API_UNAVAILABLE_IN_DEFINE","message":"All SuiteScript API Modules are unavailable while executing your define callback.",...}
```

The calls inside the entry point gave the same in all three Suitelets:

| Call                                                                       | Result                                                                                            |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `https.requestSuitelet.promise({ headers: {} })`                           | `SSS_MISSING_REQD_ARGUMENT: https.requestSuitelet: Missing a required argument: options.scriptId` |
| `createColumn({ fieldId: "entityid" })` (control)                          | returned an object                                                                                |
| `createColumn({ formula: "1", type: query.ReturnType.INTEGER })` (control) | returned an object                                                                                |
| `createColumn({ fieldId: "a", formula: "b" })`                             | `MUTUALLY_EXCLUSIVE_ARGUMENTS: Can't use mutually exclusive arguments.`                           |
| the same after `autoJoin()`                                                | `MUTUALLY_EXCLUSIVE_ARGUMENTS: Can't use mutually exclusive arguments.`                           |
| `createColumn({ label: "A" })`                                             | `NEITHER_ARGUMENT_DEFINED: One of the following arguments is mandatory: fieldId, formula`         |

## Explanation

NetSuite runs the callback when it creates the script record, whether `define` gets it inline or as the name of a function declaration, a `const` arrow function or a `const` function expression. So `search.create()`, which is refused in an inline callback, is refused in these three forms. That the other uses NetSuite refuses inline are refused there too is an inference from the shared error.

Inside the entry point the same bad calls throw in a function declaration and a `const` arrow function as in an inline callback. The two calls with both `fieldId` and `formula` fail for that pair ([query-column-field-and-formula](query-column-field-and-formula.md)), before anything is said about the missing `type`; [query-condition-sort-formula-type](query-condition-sort-formula-type.md) covers a `formula` without a `type`.

Not tested: other script types, 2.0 and 2.x, a `let` or `var`, a callback that is imported or built by a call, and a `const` function expression with the calls inside the entry point.

## Decision

No rule was changed with this page. For a 2.1 Suitelet, `search.create()` at the module scope of a callback given by name, as a function declaration, a `const` arrow function or a `const` function expression, makes the file unrunnable, so [ADR 0016](../../adr/0016-minimal-reports-only-verified-unrunnable-files.md) allows `minimal` to report it. Rules that check options may follow the name of a function declaration or a `const` arrow function into an entry point: the failures there are real. For a `const` function expression that was not tested. Whether a rule does either is the maintainer's decision.

## Cleanup

Every script record with its deployment, the custom record type, every file and the folder were deleted the same day, by posting each object's own edit form after checking its id and name, and the folder with `N/record`. A SuiteQL query afterwards found no script, deployment, record type, file or folder with the check's prefix. No setting was changed.
