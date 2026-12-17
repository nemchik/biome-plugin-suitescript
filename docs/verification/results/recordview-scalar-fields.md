# `recordView.viewItems` with a scalar `fields`

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/recordview-scalar-fields.js](../../../verification/probes/recordview-scalar-fields.js)
- **Contradictions settled:** none
- **Issue:** [#234](https://github.com/nemchik/biome-plugin-suitescript/issues/234)

## Test

```js
/**
 * Does `recordView.viewItems` reject a scalar `fields`? The type definitions
 * require an array; the type definitions repository's `commerce-recordview`
 * verification saw `fields` as a single string throw. A rule for a scalar
 * where an array is required is `error` (spec #192, user story 75); this
 * confirms it with no setup.
 *
 * With no website or item ids passed, the array form is the control: if it
 * fails with the same error as the scalar form, the account lacks the feature
 * or the ids and nothing here is evidence; if only the scalar form fails on
 * the type of `fields`, the check comes before any lookup. Item id 1 is a
 * placeholder, not a known record. Output is shapes only.
 *
 * `N/commerce/recordView` is loaded with `require` inside `run()`, never as a
 * `define` dependency: in an account without SuiteCommerce a dependency that
 * fails to load would stop the whole runner from loading.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @rule requireArrayOption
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
        let recordView;
        t("require(['N/commerce/recordView'])", () => {
            let called = "neither, before require returned";
            require(["N/commerce/recordView"], (module) => {
                recordView = module;
                called = "success";
            }, (e) => {
                called = `error: ${e?.name}: ${e?.message}`;
            });
            return called;
        });
        if (!recordView) return result;
        const shape = (r) => ({
            isArray: Array.isArray(r),
            keyCount: r && typeof r === "object" ? Object.keys(r).length : 0,
            typeof: typeof r,
        });
        t("viewItems, fields an array (control)", () =>
            shape(recordView.viewItems({ fields: ["itemid"], ids: [1] })),
        );
        t("viewItems, fields a string", () =>
            shape(recordView.viewItems({ fields: "itemid", ids: [1] })),
        );
        t("viewItems, ids a number", () =>
            shape(recordView.viewItems({ fields: ["itemid"], ids: 1 })),
        );
        return result;
    },
}));
```

## Results

```json
{
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "require(['N/commerce/recordView'])": "success",
    "viewItems, fields a string": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: fields",
    "viewItems, fields an array (control)": "THROWS: INVALID_VALUE_1_FOR_PARAMETER_2: Invalid value '1' for parameter 'ids'",
    "viewItems, ids a number": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: ids"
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

Confirmed. `N/commerce/recordView` loads in this sandbox. With `fields` as a single string, `viewItems` throws `SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: fields`. The array control gets past the type checks and fails only on the placeholder item id (`INVALID_VALUE_1_FOR_PARAMETER_2`), so the scalar error is the type check, made before any lookup. This matches the type definitions and the type definitions repository's [`commerce-recordview`](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/47f906986ddf44e251ca91c10fdddeb88bb54a57/verification/results/commerce-recordview.md) verification.

`ids` as a single number throws the same way (`SSS_INVALID_TYPE_ARG: ... ids`).

## Decision

The call throws, so `requireArrayOption` keeps `error` in `recommended` for `viewItems` `fields`, and its source comment cites this page. `ids` is not added: spec #192 scopes the rule to `cc`, `bcc` and `fields`, so a scalar `ids` is left for a follow-up.
