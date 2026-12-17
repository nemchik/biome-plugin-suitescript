# Module members Oracle documents and the type definitions lack

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/module-member-gaps.js](../../../verification/probes/module-member-gaps.js)
- **Contradictions settled:** C-009, C-031, C-032
- **Issue:** [#234](https://github.com/nemchik/biome-plugin-suitescript/issues/234)

## Test

```js
/**
 * Do the module members Oracle documents and the type definitions lack exist
 * at run time? #110's audit added them as member gaps in
 * scripts/typings-gaps.ts, each unverified: `util.isAsyncFunction` (C-009),
 * five methods (C-031) and the enums (C-032). For each it reports `typeof`,
 * and for an object the number of its keys, never a value.
 *
 * Each module is loaded with its own `require` call inside `run()`, never as a
 * `define` dependency: a module the account does not enable (`N/llm`,
 * `N/machineTranslation`, the recognition task module) could otherwise stop
 * the whole host from loading. The server `require` is expected to call back
 * before it returns; a module whose callback has not run is reported as such
 * rather than awaited.
 *
 * A writing probe only because several of these modules are classified as writing
 * (package guide, Modules); the probe only reads properties and calls
 * nothing.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @contradiction C-009
 * @contradiction C-031
 * @contradiction C-032
 */
define([], () => ({
    run() {
        const result = {};
        try {
            result.engine = {
                graal: typeof Graal,
                guess:
                    typeof Object.prototype.toSource === "function"
                        ? "2.0"
                        : typeof Promise === "function"
                          ? "2.1"
                          : "unknown",
                promise: typeof Promise,
                toSource: typeof Object.prototype.toSource,
            };
        } catch (e) {
            result.engine = `THROWS: ${e.name}: ${e.message}`;
        }
        const describe = (module, name) => {
            try {
                const value = module[name];
                if (value !== null && typeof value === "object") {
                    return `object, ${Object.keys(value).length} keys`;
                }
                return typeof value;
            } catch (e) {
                return `THROWS: ${e.name}: ${e.message}`;
            }
        };
        // Runs one require and reports the members, or why it could not.
        const check = (label, names, load) => {
            const out = { loaded: "neither, before require returned" };
            try {
                load(
                    (module) => {
                        out.loaded = "success";
                        for (const name of names)
                            out[name] = describe(module, name);
                    },
                    (e) => {
                        out.loaded = `error: ${e?.name}: ${e?.message}`;
                    },
                );
            } catch (e) {
                out.loaded = `THROWS: ${e.name}: ${e.message}`;
            }
            result[label] = out;
        };

        check("N/util", ["isAsyncFunction"], (ok, fail) =>
            require(["N/util"], ok, fail),
        );
        check("N/action", ["getBulkStatus"], (ok, fail) =>
            require(["N/action"], ok, fail),
        );
        check("N/certificateControl", ["lock", "unlock"], (ok, fail) =>
            require(["N/certificateControl"], ok, fail),
        );
        check("N/keyControl", ["lock", "unlock"], (ok, fail) =>
            require(["N/keyControl"], ok, fail),
        );
        check("N/https", ["HashAlg"], (ok, fail) =>
            require(["N/https"], ok, fail),
        );
        check(
            "N/llm",
            [
                "ChatRole",
                "EmbedModelFamily",
                "ModelFamily",
                "ReRankModelFamily",
                "ReasoningEffort",
                "SafetyMode",
                "ToolParameterType",
                "Truncate",
            ],
            (ok, fail) => require(["N/llm"], ok, fail),
        );
        check("N/machineTranslation", ["Language"], (ok, fail) =>
            require(["N/machineTranslation"], ok, fail),
        );
        check(
            "N/query",
            ["PeriodAdjustment", "PeriodCode", "PeriodType"],
            (ok, fail) => require(["N/query"], ok, fail),
        );
        check(
            "N/sftp",
            [
                "DEFAULT_PORT_NUMBER",
                "MAX_CONNECT_TIMEOUT",
                "MAX_PORT_NUMBER",
                "MIN_CONNECT_TIMEOUT",
                "MIN_PORT_NUMBER",
            ],
            (ok, fail) => require(["N/sftp"], ok, fail),
        );
        check("N/task", ["ActionCondition"], (ok, fail) =>
            require(["N/task"], ok, fail),
        );
        check(
            "N/task/accounting/recognition",
            ["TaskStatus", "TaskType"],
            (ok, fail) => require(["N/task/accounting/recognition"], ok, fail),
        );
        check(
            "N/workbook",
            [
                "Aggregation",
                "AspectType",
                "ChartType",
                "ConstantType",
                "DateTimeHierarchy",
                "DateTimeProperty",
                "ExpressionType",
                "FontStyle",
                "FontWeight",
                "Image",
                "Position",
                "Stacking",
                "TemporalUnit",
                "TextAlign",
                "TextDecorationLine",
                "TextDecorationStyle",
                "TotalLine",
                "Unit",
            ],
            (ok, fail) => require(["N/workbook"], ok, fail),
        );
        return result;
    },
}));
```

## Results

```json
{
    "N/action": {
        "getBulkStatus": "function",
        "loaded": "success"
    },
    "N/certificateControl": {
        "loaded": "success",
        "lock": "function",
        "unlock": "function"
    },
    "N/https": {
        "HashAlg": "object, 4 keys",
        "loaded": "success"
    },
    "N/keyControl": {
        "loaded": "success",
        "lock": "function",
        "unlock": "function"
    },
    "N/llm": {
        "ChatRole": "object, 3 keys",
        "EmbedModelFamily": "object, 2 keys",
        "ModelFamily": "object, 10 keys",
        "ReRankModelFamily": "object, 2 keys",
        "ReasoningEffort": "object, 5 keys",
        "SafetyMode": "object, 2 keys",
        "ToolParameterType": "object, 6 keys",
        "Truncate": "object, 3 keys",
        "loaded": "success"
    },
    "N/machineTranslation": {
        "Language": "object, 31 keys",
        "loaded": "success"
    },
    "N/query": {
        "PeriodAdjustment": "object, 2 keys",
        "PeriodCode": "object, 30 keys",
        "PeriodType": "object, 2 keys",
        "loaded": "success"
    },
    "N/sftp": {
        "DEFAULT_PORT_NUMBER": "number",
        "MAX_CONNECT_TIMEOUT": "number",
        "MAX_PORT_NUMBER": "number",
        "MIN_CONNECT_TIMEOUT": "number",
        "MIN_PORT_NUMBER": "number",
        "loaded": "success"
    },
    "N/task": {
        "ActionCondition": "object, 1 keys",
        "loaded": "success"
    },
    "N/task/accounting/recognition": {
        "TaskStatus": "object, 4 keys",
        "TaskType": "object, 2 keys",
        "loaded": "success"
    },
    "N/util": {
        "isAsyncFunction": "function",
        "loaded": "success"
    },
    "N/workbook": {
        "Aggregation": "object, 7 keys",
        "AspectType": "object, 2 keys",
        "ChartType": "object, 4 keys",
        "ConstantType": "object, 11 keys",
        "DateTimeHierarchy": "object, 2 keys",
        "DateTimeProperty": "object, 7 keys",
        "ExpressionType": "object, 31 keys",
        "FontStyle": "object, 3 keys",
        "FontWeight": "object, 2 keys",
        "Image": "object, 3 keys",
        "Position": "object, 5 keys",
        "Stacking": "object, 3 keys",
        "TemporalUnit": "object, 15 keys",
        "TextAlign": "object, 4 keys",
        "TextDecorationLine": "object, 4 keys",
        "TextDecorationStyle": "object, 5 keys",
        "TotalLine": "object, 3 keys",
        "Unit": "object, 14 keys",
        "loaded": "success"
    },
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    }
}
```

Usage (governance units remaining before and after the run; information only, never part of the expected output):

```json
{
    "RESTlet": {
        "after": 4990,
        "before": 5000
    },
    "RESTlet host": {
        "after": 4960,
        "before": 4960
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

## Explanation

Every member exists at runtime on NetSuite 2026.2, and every module loaded in this sandbox:

- C-031: `action.getBulkStatus`, `certificateControl.lock` and `unlock`, `keyControl.lock` and `unlock` are functions.
- C-032: `https.HashAlg` (4 keys; the `https-securestring-hash` results page from #230 lists them: MD5, SHA1, SHA256, SHA512); the eight `llm` enums; `machineTranslation.Language` (31 keys); `query.PeriodAdjustment`, `PeriodCode` and `PeriodType`; the five `sftp` constants (numbers); `task.ActionCondition`; `recognition.TaskStatus` and `TaskType`; and the eighteen `workbook` enums are all present (key counts above).
- C-009: `util.isAsyncFunction` is a function, as [util-type-checks](util-type-checks.md) already showed.

So Oracle's module pages are right, and the type definitions are missing these declarations.

## Decision

The member gaps in `scripts/typings-gaps.ts` stay, so `noUnknownModuleMember` does not report these members; the file's comment now cites this page instead of "no member here has been run yet". C-031 and C-032 are verified. The missing declarations are for the type definitions project; no issue is drafted here.
