# Reserved words as property names in a SuiteScript 2.1 server script

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** deployed RESTlet (the verification runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/reserved-word-property.js](../../../verification/probes/reserved-word-property.js)
- **Contradictions settled:** C-027
- **Issue:** [#239](https://github.com/nemchik/biome-plugin-suitescript/issues/239)

## Test

```js
/**
 * Is a reserved word as a property name (`{ extends: 1 }`) a SyntaxError in a
 * 2.1 server script? Oracle says yes; ECMAScript 5.1 and later allow it, and
 * Biome parses it (C-027; D-01 in docs/research/suitescript-2-0-vs-2-1.md).
 * Every case is compiled from a string with `new Function`: a syntax error in
 * a probe file would fail the whole deploy. The binding cases (`var extends`)
 * are errors in any modern engine and are the control. If the "Function
 * compiles" key throws, nothing here is evidence and the case needs a hand
 * check.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @contradiction C-027
 */
define([], () => ({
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
        t("Function compiles", () => new Function("return 1")());
        const cases = {
            "binding: var extends": "var extends = 1; return extends",
            "binding: var let (sloppy)": "var let = 1; return let",
            "member: o.class": "var o = {}; o.class = 1; return o.class",
            "property: { class: 1 }.class": "return ({ class: 1 }).class",
            "property: { default: 1 }.default":
                "return ({ default: 1 }).default",
            "property: { extends: 1 }.extends":
                "return ({ extends: 1 }).extends",
            "property: { import: 1 }.import": "return ({ import: 1 }).import",
            "property: { super: 1 }.super": "return ({ super: 1 }).super",
        };
        for (const key of Object.keys(cases)) {
            t(key, () => new Function(cases[key])());
        }
        return result;
    },
}));
```

## Results

```json
{
    "Function compiles": 1,
    "binding: var extends": "THROWS: SyntaxError: <function>:1:4 expected BindingIdentifier or BindingPattern\nvar extends = 1; return extends\n    ^",
    "binding: var let (sloppy)": 1,
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "member: o.class": 1,
    "property: { class: 1 }.class": 1,
    "property: { default: 1 }.default": 1,
    "property: { extends: 1 }.extends": 1,
    "property: { import: 1 }.import": 1,
    "property: { super: 1 }.super": 1
}
```

Usage (governance units remaining before and after the run; information only, never part of the expected output):

```json
{
    "RESTlet": {
        "after": 5000,
        "before": 5000
    }
}
```

## Explanation

`new Function` compiles in 2.1, so the cases are evidence. A reserved word as a property name works: `o.class`, and `{ class }`, `{ default }`, `{ extends }`, `{ import }` and `{ super }` as object keys all compile and return their value. As a binding, `var extends` is a `SyntaxError`, while `var let` works in sloppy (non-module) function code.

Oracle's [Reserved Words as Identifiers](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/subsect_158755288674.html) says `{extends: 'test'}` is a SyntaxError in 2.1. That is wrong for property names, as ECMAScript 5.1 and later allow them; it is right for bindings (D-01 in [the 2.0 vs 2.1 research](../../research/suitescript-2-0-vs-2-1.md)).

## Decision

No plugin rule. Biome already reports a reserved word as a binding (a parse error in a `.js` file, which Biome parses as a module), and a reserved word as a property name works. C-027 is verified.
