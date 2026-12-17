# Rhino-only error properties and non-ISO `new Date` strings in a SuiteScript 2.1 server script

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** deployed RESTlet (the verification runner); hand check (2026-12-16, batch 3) by an agent with the maintainer's authorization: a 2.0-tagged and a 2.1-tagged RESTlet script record with the same ES5 body, created with SuiteCloud `project:deploy` and called (`GET check=9`) with a same-origin `fetch` in the logged-in browser session (account preferences: "Execute SuiteScript 2.x Server Scripts as" 2.0, "Execute SuiteScript 2.0 Server Scripts as 2.1" unchecked)
- **Script type:** RESTlet
- **Probe:** [verification/probes/rhino-leftovers.js](../../../verification/probes/rhino-leftovers.js)
- **Contradictions settled:** none
- **Issue:** [#239](https://github.com/nemchik/biome-plugin-suitescript/issues/239)

## Test

```js
/**
 * Do Rhino-only behaviours that legacy 2.0 code may rely on survive in a 2.1
 * server script? Not on Oracle's differences page: candidates from the move
 * from Rhino (2.0) to GraalJS (2.1), listed as unverified in
 * docs/research/suitescript-2-0-vs-2-1.md ("Candidates outside Oracle's
 * list"). Reads the Rhino error properties on a caught engine error and on a
 * caught `SuiteScriptError`, and how `new Date` parses non-ISO strings.
 * Values are types or ISO strings, never a file name or line text.
 *
 * No rule or contradiction yet: a difference found here goes to #233.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @tooling
 */
define(["N/query"], (query) => ({
    run() {
        const result = {};
        const t = (key, fn) => {
            try {
                result[key] = fn();
            } catch (e) {
                result[key] = `THROWS: ${e.name}: ${e.message}`;
            }
        };
        t("engine", () => ({
            graal: typeof Graal,
            guess:
                typeof Object.prototype.toSource === "function"
                    ? "2.0"
                    : typeof Promise === "function"
                      ? "2.1"
                      : "unknown",
            promise: typeof Promise,
            toSource: typeof Object.prototype.toSource,
        }));
        const caught = (fn) => {
            try {
                fn();
            } catch (e) {
                return e;
            }
            return undefined;
        };
        const rhinoProperties = (e) => ({
            columnNumber: typeof e.columnNumber,
            fileName: typeof e.fileName,
            javaException: typeof e.javaException,
            lineNumber: typeof e.lineNumber,
            rhinoException: typeof e.rhinoException,
            stack: Array.isArray(e.stack) ? "array" : typeof e.stack,
        });
        t("TypeError from the engine", () =>
            rhinoProperties(
                caught(() => {
                    const nothing = null;
                    return nothing.x;
                }),
            ),
        );
        t("new Error('m')", () => rhinoProperties(new Error("m")));
        t("SuiteScriptError from query.runSuiteQL", () =>
            rhinoProperties(
                caught(() =>
                    query.runSuiteQL({
                        query: "SELECT nothing FROM no_such_table",
                    }),
                ),
            ),
        );
        const parsed = (text) => {
            const date = new Date(text);
            return Number.isNaN(date.getTime())
                ? "Invalid Date"
                : date.toISOString();
        };
        for (const text of [
            "1/15/2025",
            "15/1/2025",
            "2025-01-15",
            "2025/01/15",
            "January 15, 2025",
            "15 Jan 2025",
            "Jan 15 2025 10:00:00 GMT",
        ]) {
            t(`new Date('${text}')`, () => parsed(text));
        }
        t("timezone offset in minutes on 2025-01-15", () =>
            new Date(Date.UTC(2025, 0, 15)).getTimezoneOffset(),
        );
        return result;
    },
}));
```

### Hand check: 2.0 against 2.1

The runner is a 2.1 RESTlet, so it can not show the 2.0 side. Check 9 of two RESTlet script records, the same ES5 body tagged `@NApiVersion 2.0` and `@NApiVersion 2.1` (the RESTlet's other check, `check4`, is on [record-decimal-trailing-zeros-saved](record-decimal-trailing-zeros-saved.md)). Syntax that 2.1 might reject is compiled from strings with `new Function`, so the file itself loads in both engines.

```js
function check9() {
    var out = {};
    function t(k, f) {
        try {
            out[k] = f();
        } catch (e) {
            out[k] = "THROWS: " + e.name + ": " + e.message;
        }
    }
    var g = (function () {
        return this;
    })();
    t("typeof globalThis-like", function () {
        return typeof g;
    });
    t("typeof Object.prototype.toSource", function () {
        return typeof Object.prototype.toSource;
    });
    t("({a:1}).toSource()", function () {
        return { a: 1 }.toSource();
    });
    t("typeof uneval", function () {
        return typeof uneval;
    });
    t("uneval({a:1})", function () {
        return uneval({ a: 1 });
    });
    t("typeof Object.prototype.__defineGetter__", function () {
        return typeof Object.prototype.__defineGetter__;
    });
    t("__defineGetter__ works", function () {
        var o = {};
        o.__defineGetter__("x", function () {
            return 7;
        });
        return o.x;
    });
    t("typeof Object.prototype.__lookupGetter__", function () {
        return typeof Object.prototype.__lookupGetter__;
    });
    t("typeof importPackage", function () {
        return typeof importPackage;
    });
    t("typeof importClass", function () {
        return typeof importClass;
    });
    t("typeof JavaImporter", function () {
        return typeof JavaImporter;
    });
    t("typeof java", function () {
        return typeof java;
    });
    t("typeof Packages", function () {
        return typeof Packages;
    });
    t("typeof Java", function () {
        return typeof Java;
    });
    t("typeof Graal", function () {
        return typeof Graal;
    });
    t("typeof Polyglot", function () {
        return typeof Polyglot;
    });
    t("typeof XML (E4X)", function () {
        return typeof XML;
    });
    t("typeof Iterator", function () {
        return typeof Iterator;
    });
    t("typeof StopIteration", function () {
        return typeof StopIteration;
    });
    t("typeof print", function () {
        return typeof print;
    });
    t("typeof load", function () {
        return typeof load;
    });
    t("typeof sync", function () {
        return typeof sync;
    });
    t("typeof Function constructor", function () {
        return typeof Function;
    });
    t("new Function control", function () {
        return new Function("return 1 + 1;")();
    });
    t("for each (new Function)", function () {
        return new Function(
            "var s = 0; for each (var x in [1, 2, 3]) s += x; return s;",
        )();
    });
    t("expression closure (new Function)", function () {
        return new Function("var f = function (x) x * 2; return f(4);")();
    });
    t("E4X literal (new Function)", function () {
        return new Function("var x = <a>1</a>; return String(x);")();
    });
    t("eval control", function () {
        return eval("1 + 2");
    });
    return out;
}
function get(params) {
    var out = params.check === "4" ? check4() : check9();
    out.engine = {
        promise: typeof Promise,
        toSource: typeof Object.prototype.toSource,
        intl: typeof Intl,
    };
    return JSON.stringify(out);
}
```

## Results

```json
{
    "SuiteScriptError from query.runSuiteQL": {
        "columnNumber": "undefined",
        "fileName": "undefined",
        "javaException": "undefined",
        "lineNumber": "undefined",
        "rhinoException": "undefined",
        "stack": "array"
    },
    "TypeError from the engine": {
        "columnNumber": "undefined",
        "fileName": "undefined",
        "javaException": "undefined",
        "lineNumber": "undefined",
        "rhinoException": "undefined",
        "stack": "string"
    },
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "new Date('1/15/2025')": "2025-01-15T08:00:00.000Z",
    "new Date('15 Jan 2025')": "2025-01-15T08:00:00.000Z",
    "new Date('15/1/2025')": "Invalid Date",
    "new Date('2025-01-15')": "2025-01-15T00:00:00.000Z",
    "new Date('2025/01/15')": "2025-01-15T08:00:00.000Z",
    "new Date('Jan 15 2025 10:00:00 GMT')": "2025-01-15T10:00:00.000Z",
    "new Date('January 15, 2025')": "2025-01-15T08:00:00.000Z",
    "new Error('m')": {
        "columnNumber": "undefined",
        "fileName": "undefined",
        "javaException": "undefined",
        "lineNumber": "undefined",
        "rhinoException": "undefined",
        "stack": "string"
    },
    "timezone offset in minutes on 2025-01-15": 480
}
```

Usage (governance units remaining before and after the run; information only, never part of the expected output):

```json
{
    "RESTlet": {
        "after": 4990,
        "before": 5000
    }
}
```

### Hand check: 2.0 against 2.1

| Key                                              | 2.0 (Rhino)                                                        | 2.1                                                                   |
| ------------------------------------------------ | ------------------------------------------------------------------ | --------------------------------------------------------------------- |
| `typeof globalThis-like`                         | `"object"`                                                         | `"object"`                                                            |
| `typeof Object.prototype.toSource`               | `"function"`                                                       | `"undefined"`                                                         |
| `({a:1}).toSource()`                             | `"({a:1})"`                                                        | `THROWS: TypeError: (intermediate value).toSource is not a function`  |
| `typeof uneval`                                  | `"function"`                                                       | `"undefined"`                                                         |
| `uneval({a:1})`                                  | `"({a:1})"`                                                        | `THROWS: ReferenceError: uneval is not defined`                       |
| `typeof Object.prototype.__defineGetter__`       | `"function"`                                                       | `"function"`                                                          |
| `__defineGetter__ works`                         | 7                                                                  | 7                                                                     |
| `typeof Object.prototype.__lookupGetter__`       | `"function"`                                                       | `"function"`                                                          |
| `typeof importPackage`, `typeof importClass`     | `"undefined"`                                                      | `"undefined"`                                                         |
| `typeof JavaImporter`                            | `"function"`                                                       | `"undefined"`                                                         |
| `typeof java`                                    | `"object"`                                                         | `"undefined"`                                                         |
| `typeof Packages`                                | `"object"`                                                         | `"undefined"`                                                         |
| `typeof Java`, `typeof Graal`, `typeof Polyglot` | `"undefined"`                                                      | `"undefined"`                                                         |
| `typeof XML (E4X)`                               | `"undefined"`                                                      | `"undefined"`                                                         |
| `typeof Iterator`                                | `"function"`                                                       | `"function"`                                                          |
| `typeof StopIteration`                           | `"object"`                                                         | `"undefined"`                                                         |
| `typeof print`                                   | `"undefined"`                                                      | `"function"`                                                          |
| `typeof load`                                    | `"undefined"`                                                      | `"function"`                                                          |
| `typeof sync`                                    | `"undefined"`                                                      | `"undefined"`                                                         |
| `typeof Function constructor`                    | `"function"`                                                       | `"function"`                                                          |
| `new Function control`                           | 2                                                                  | 2                                                                     |
| `for each (new Function)`                        | 6                                                                  | `THROWS: SyntaxError: <function>:1:15 Expected ( but found each`      |
| `expression closure (new Function)`              | `THROWS: SyntaxError: missing { before function body`              | `THROWS: SyntaxError: <function>:1:21 Expected { but found x`         |
| `E4X literal (new Function)`                     | `THROWS: SyntaxError: syntax error`                                | `THROWS: SyntaxError: <function>:1:8 Expected an operand but found <` |
| `eval control`                                   | 3                                                                  | 3                                                                     |
| `engine`                                         | `{"promise":"undefined","toSource":"function","intl":"undefined"}` | `{"promise":"function","toSource":"undefined","intl":"object"}`       |

The 2.1 syntax errors also quote the source line and a caret, left out here. With "Execute SuiteScript 2.0 Server Scripts as 2.1" checked, the 2.0 RESTlet gave the 2.1 column ([engine-20-to-21-switch](engine-20-to-21-switch.md)).

## Explanation

These candidates are not on Oracle's list of 2.0/2.1 differences ("Candidates outside Oracle's list" in [the 2.0 vs 2.1 research](../../research/suitescript-2-0-vs-2-1.md)). In 2.1:

- `fileName`, `lineNumber`, `columnNumber`, `rhinoException` and `javaException` are `undefined` on an engine `TypeError`, a `new Error`, and a `SuiteScriptError` thrown by `N/query`. Legacy catch blocks that read them get `undefined`.
- `stack` is a string on native errors and an array on a `SuiteScriptError`.
- `new Date` parses `'1/15/2025'`, `'2025/01/15'`, `'15 Jan 2025'` and `'January 15, 2025'` as local midnight in the server's time zone (Pacific, offset 480 minutes in January), `'2025-01-15'` as UTC midnight, and rejects `'15/1/2025'` (Invalid Date).

The 2.0 side of the error properties and `new Date` was not observed (the runner is 2.1), so these show what 2.1 does, not that it differs from 2.0.

The hand check compares Rhino's other leftovers in both engines:

- **Rhino only (gone in 2.1):** `toSource`, `uneval`, `for each`, `JavaImporter`, `java`, `Packages` and `StopIteration`. Code that uses any of them works in a 2.0 script and fails in 2.1 (a `TypeError`, a `ReferenceError` or a `SyntaxError`).
- **In both:** `__defineGetter__` and `__lookupGetter__` (Annex B, still in the 2.1 engine) and an `Iterator` global (Rhino's legacy one in 2.0, ES2025's in 2.1: same name, different object). `new Function` and `eval` compile code in both.
- **In neither:** `importPackage`, `importClass`, E4X (`XML` and XML literals), expression closures, `Java`, `Graal`, `Polyglot` and `sync`. NetSuite's Rhino has no E4X and no `importPackage`, although stock Rhino can have both.
- **2.1 only:** `print` and `load` globals (shell functions of the 2.1 engine). A 2.1 script that defines its own `print` or `load` shadows them.

## Decision

No rule in #239, whose ticket lists none for these. Reading a Rhino error property is always `undefined` in 2.1, so a future rule could report `e.lineNumber`, `e.fileName`, `e.rhinoException` and `e.javaException` without a 2.0 comparison; it is left for a later ticket.

The hand check backs `noToSource` (D-08: `toSource` exists only in 2.0) with a direct 2.0 comparison; that rule already reports it ([to-source](to-source.md)). `uneval`, `for each`, `JavaImporter`, `java`, `Packages` and `StopIteration` fail in 2.1 the same way. `for each` is a parse error Biome already reports; the rest are rare in SuiteScript and get no rule in #239 (left for a later ticket, like the error properties).
