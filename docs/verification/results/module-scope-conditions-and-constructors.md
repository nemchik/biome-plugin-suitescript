# A refused use at module scope refuses the script record when it runs: inside a true condition or a constructor, but not in a false condition or a class nobody constructs

- **NetSuite version:** 2026.2
- **Account type:** sandbox ("Execute SuiteScript 2.x Server Scripts as" 2.0, "Execute SuiteScript 2.0 Server Scripts as 2.1" unchecked; read before and after, not changed)
- **Date:** 2026-12-26
- **Method:** hand check by an agent with the maintainer's authorization in that session ([ADR 0015](../../adr/0015-agents-run-hand-checks-only-when-the-maintainer-authorizes-them.md)), not a runner probe: `project:deploy` of a disposable SDF project with SuiteCloud CLI 4.1.1, one new script record per deploy, status Testing; each Suitelet that was created was then opened with a same-origin request in the logged-in browser
- **Script type:** Suitelet
- **Contradictions settled:** none
- **Issue:** [#269](https://github.com/nemchik/biome-plugin-suitescript/issues/269), [#267](https://github.com/nemchik/biome-plugin-suitescript/issues/267)

## Test

Six 2.1 Suitelets. A use inside a condition that is true while NetSuite creates the record:

```js
/**
 * Hand check: conditions and constructors.
 *
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/search"], (search) => {
    let early;
    if (typeof search.create === "function") {
        early = search.create({ type: "customer" });
    }
    return {
        onRequest(context) {
            context.response.write("ran: " + typeof early);
        },
    };
});
```

The same with a condition that is false, `if (typeof search.create !== "function")`. And a `log` call in a true one:

```js
/**
 * Hand check: conditions and constructors.
 *
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/log"], (log) => {
    let early;
    if (typeof log.debug === "function") {
        early = "reached";
        log.debug({ title: "bpsev3", details: "module scope" });
    }
    return {
        onRequest(context) {
            context.response.write("ran: " + typeof early);
        },
    };
});
```

A constructor that calls the API, run by a `new` at module scope:

```js
/**
 * Hand check: conditions and constructors.
 *
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/search"], (search) => {
    class Service {
        constructor() {
            this.s = search.create({ type: "customer" });
        }
    }
    const early = new Service();
    return {
        onRequest(context) {
            context.response.write("ran: " + typeof early);
        },
    };
});
```

The same call in an instance field:

```js
/**
 * Hand check: conditions and constructors.
 *
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/search"], (search) => {
    class Service {
        s = search.create({ type: "customer" });
    }
    const early = new Service();
    return {
        onRequest(context) {
            context.response.write("ran: " + typeof early);
        },
    };
});
```

And the control, a class with both that nothing constructs:

```js
/**
 * Hand check: conditions and constructors.
 *
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/search"], (search) => {
    class Service {
        s = search.create({ type: "customer" });
        constructor() {
            this.t = search.create({ type: "customer" });
        }
    }
    const early = Service;
    return {
        onRequest(context) {
            context.response.write("ran: " + typeof early);
        },
    };
});
```

Controls, deployed first: a Suitelet with only `var early = typeof record.create;` at module scope was created and ran, and one with `var early = record.create({ type: "customer" });` there was refused, in 2.1, 2.0 and 2.x alike.

## Results

| Case                                  | Result                              |
| ------------------------------------- | ----------------------------------- |
| `search.create()`, true condition     | refused at `CUSTOM_OBJECT_CREATION` |
| `search.create()`, false condition    | created, ran: `undefined`           |
| `log.debug()`, true condition         | refused at `CUSTOM_OBJECT_CREATION` |
| `new`, call in the constructor        | refused at `CUSTOM_OBJECT_CREATION` |
| `new`, call in an instance field      | refused at `CUSTOM_OBJECT_CREATION` |
| the class declared, never constructed | created, ran: `function`            |

The refusal of the constructor case (the error's `cause`, which repeats it, is left out):

```text
Details: Fail to evaluate script: {"type":"error.SuiteScriptError","name":"SUITESCRIPT_API_UNAVAILABLE_IN_DEFINE","message":"All SuiteScript API Modules are unavailable while executing your define callback.","id":"","stack":["Error\n    at new Service (/SuiteScripts/bpsev3/bpsev3_new_ctor.js:10:29)\n    at /SuiteScripts/bpsev3/bpsev3_new_ctor.js:13:19"], ...}
```

The stacks of the other two `search.create()` refusals:

- true condition: `at /SuiteScripts/bpsev3/bpsev3_if_true_search.js:10:24`
- instance field: `at Service.<anonymous> (/SuiteScripts/bpsev3/bpsev3_new_field.js:9:20)`, `at new Service (...:8:5)`, `at ...:11:19`

The `log.debug()` refusal has only the message: `Fail to evaluate script: All SuiteScript API Modules are unavailable while executing your define callback.`

## Explanation

What counts is whether the use runs while NetSuite creates the record, as [unrunnable-entry-scripts](unrunnable-entry-scripts.md) found for a call to a local function. Each of the three `search.create()` stacks points at the call under test, so those refusals are about it and not about the class or the condition. The `log.debug()` refusal has no stack.

Not tested: a loop, code after an early `return`, a subclass, a static field, a method called on the new object, a condition whose value differs between creation and run time, other script types, and 2.0 or 2.x.

## Decision

No rule was changed with this page.

- [#269](https://github.com/nemchik/biome-plugin-suitescript/issues/269): a refused use in a condition fails only when the condition is true, so it is an `error` for `recommended` and not for `minimal` ([ADR 0016](../../adr/0016-minimal-reports-only-verified-unrunnable-files.md)).
- [#267](https://github.com/nemchik/biome-plugin-suitescript/issues/267): a `new X()` that always runs at module scope, where X's constructor or instance field makes a refused call, is unrunnable, so `minimal` may report it. A class that is only declared must stay unreported for a call in its constructor or an instance field. A static field or block runs when the class is declared, so this does not cover them.

## Cleanup

Every script record with its deployment, every file and the folder were deleted the same day, by posting each object's own edit form after checking its id and name, and the folder with `N/record`. A SuiteQL query afterwards found no script, deployment, file or folder with the check's prefix. No setting was changed.
