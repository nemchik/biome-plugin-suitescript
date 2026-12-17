# `setValue(616.00)` saved and read back: 2.0 against 2.1

- **NetSuite version:** 2026.2
- **Account type:** sandbox (account preferences: "Execute SuiteScript 2.x Server Scripts as" 2.0, "Execute SuiteScript 2.0 Server Scripts as 2.1" unchecked)
- **Date:** 2026-12-16
- **Method:** hand check by an agent with the maintainer's authorization, not a runner probe: two RESTlet script records with the same ES5 body (one tagged 2.0, one tagged 2.1) and a throwaway custom record type with a text, a currency and a float field, created with SuiteCloud `project:deploy`, called (`GET check=4`) with a same-origin `fetch` in the logged-in browser session; every record the script saved was deleted by the script, and the record type afterwards
- **Script type:** RESTlet
- **Contradictions settled:** none
- **Issue:** [#239](https://github.com/nemchik/biome-plugin-suitescript/issues/239) (spec [#192](https://github.com/nemchik/biome-plugin-suitescript/issues/192))

Oracle's [Set Decimal Number with Trailing Zeros](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/subsect_159526585508.html) says `setValue` with `616.00` stores a double (`616.0`) in 2.0 and an integer (`616`) in 2.1 (D-10 in [the 2.0 vs 2.1 research](../../research/suitescript-2-0-vs-2-1.md)). [record-decimal-trailing-zeros](record-decimal-trailing-zeros.md) read the value in 2.1 in memory only. This page saves the record and reads it back in both engines.

## Test

The 2.1 RESTlet's check 4 (the 2.0 one is the same file tagged `@NApiVersion 2.0`). `customrecord_bps3_probe` has `name`, `custrecord_bps3_txt` (Free-Form Text), `custrecord_bps3_cur` (Currency) and `custrecord_bps3_dec` (Decimal Number).

```js
/**
 * Checks 4 (#239 D-10) and 9 (#239 Rhino leftovers) in a 2.1 RESTlet. GET check=4 or check=9.
 *
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
define(["N/record", "N/search", "N/query"], function (record, search, query) {
    function describe(v) {
        var j;
        try {
            j = JSON.stringify(v);
        } catch (e) {
            j = "THROWS " + e.name;
        }
        var c = "n/a";
        try {
            c =
                v === null || v === undefined
                    ? String(v)
                    : Object.prototype.toString.call(v);
        } catch (e) {
            c = "THROWS";
        }
        return { string: String(v), typeof: typeof v, json: j, cls: c };
    }
    function check4() {
        var out = {};
        function t(k, f) {
            try {
                out[k] = f();
            } catch (e) {
                out[k] = "THROWS: " + e.name + ": " + e.message;
            }
        }
        t("literal String(616.00)", function () {
            return String(616.0);
        });
        t("literal 616.00 + ''", function () {
            return 616.0 + "";
        });
        t("literal (616.00).toFixed(2)", function () {
            return (616.0).toFixed(2);
        });
        t("literal JSON.stringify({a: 616.00})", function () {
            return JSON.stringify({ a: 616.0 });
        });
        t("literal JSON.stringify(616.10)", function () {
            return JSON.stringify(616.1);
        });
        var fields = [
            "name",
            "custrecord_bps3_txt",
            "custrecord_bps3_cur",
            "custrecord_bps3_dec",
        ];
        var rec;
        t("record.create", function () {
            rec = record.create({ type: "customrecord_bps3_probe" });
            return "ok";
        });
        if (!rec) return out;
        for (var i = 0; i < fields.length; i++) {
            (function (f) {
                t("setValue 616.00 then getValue: " + f, function () {
                    rec.setValue({ fieldId: f, value: 616.0 });
                    return describe(rec.getValue({ fieldId: f }));
                });
            })(fields[i]);
        }
        var id;
        t("save", function () {
            id = rec.save();
            return id ? "ok" : String(id);
        });
        if (!id) return out;
        t("record.load getValue/getText", function () {
            var r = record.load({ type: "customrecord_bps3_probe", id: id });
            var o = {};
            for (var i = 0; i < fields.length; i++) {
                o[fields[i]] = {
                    value: describe(r.getValue({ fieldId: fields[i] })),
                };
                try {
                    o[fields[i]].text = r.getText({ fieldId: fields[i] });
                } catch (e) {
                    o[fields[i]].text = "THROWS: " + e.name;
                }
            }
            return o;
        });
        t("search.lookupFields", function () {
            var l = search.lookupFields({
                type: "customrecord_bps3_probe",
                id: id,
                columns: fields,
            });
            var o = {};
            for (var k in l) o[k] = describe(l[k]);
            return o;
        });
        t("SuiteQL", function () {
            var rows = query
                .runSuiteQL({
                    query: "SELECT name, custrecord_bps3_txt, custrecord_bps3_cur, custrecord_bps3_dec FROM customrecord_bps3_probe WHERE id = ?",
                    params: [id],
                })
                .asMappedResults();
            var o = {};
            for (var k in rows[0]) o[k] = describe(rows[0][k]);
            return o;
        });
        t("delete", function () {
            record["delete"]({ type: "customrecord_bps3_probe", id: id });
            return "ok";
        });
        return out;
    }
    // check9() is on the rhino-leftovers page.
    function get(params) {
        var out = params.check === "4" ? check4() : check9();
        out.engine = {
            promise: typeof Promise,
            toSource: typeof Object.prototype.toSource,
            intl: typeof Intl,
        };
        return JSON.stringify(out);
    }
    return { get: get };
});
```

## Results

Before the save, both engines gave the same: `String(616.00)`, `616.00 + ''` `"616"`; `(616.00).toFixed(2)` `"616.00"`; `JSON.stringify({a: 616.00})` `{"a":616}`; `JSON.stringify(616.10)` `"616.1"`; `getValue` after `setValue(616.00)` on each of the four fields the number 616.

After the save (strings in quotes, numbers bare):

|                                            | 2.0 (Rhino)                               | 2.1                                   |
| ------------------------------------------ | ----------------------------------------- | ------------------------------------- |
| `record.load` `name` value / text          | `"616.0"` / `"616.0"`                     | `"616"` / `"616"`                     |
| `record.load` text field value / text      | `"616.0"` / `"616.0"`                     | `"616"` / `"616"`                     |
| `record.load` currency value / text        | 616 / `"616.00"`                          | 616 / `"616.00"`                      |
| `record.load` float value / text           | 616 / `"616.0"`                           | 616 / `"616.0"`                       |
| `lookupFields` name, text, currency, float | `"616.0"`, `"616.0"`, `"616.00"`, `"616"` | `"616"`, `"616"`, `"616.00"`, `"616"` |
| SuiteQL name, text, currency, float        | `"616.0"`, `"616.0"`, 616, 616            | `"616"`, `"616"`, 616, 616            |

Engine: 2.0 `{"promise":"undefined","toSource":"function","intl":"undefined"}`, 2.1 `{"promise":"function","toSource":"undefined","intl":"object"}`. `delete` returned ok in both.

A first run failed to save in both engines with `USER_ERROR: Please enter value(s) for: bps3 cred ok, bps3 key ok`: the user event of [custpage-prefix](custpage-prefix.md)'s hand check added a credential and a secret key field in `beforeLoad`, which ran for the RESTlet's `record.create` too. The user event was limited to the user interface context and the run repeated (the table above).

## Explanation

Oracle's D-10 claim is right for text fields, but only once the value is **saved**: a number set on a text field (`name` and a Free-Form Text field) is stored as `"616.0"` by 2.0 and `"616"` by 2.1, and every read path (`record.load`, `lookupFields`, SuiteQL) returns that stored text. In memory, before the save, both engines return the number 616, which is why [record-decimal-trailing-zeros](record-decimal-trailing-zeros.md) saw no difference. Currency and float fields store a number and read back the same in both.

The difference is not about the trailing zeros in the literal: `616.00` and `616` are the same JavaScript number. It is how each engine turns a whole number into the text a text field stores (Rhino's Java double `616.0`). A computed whole number set on a text field would differ the same way.

With "Execute SuiteScript 2.0 Server Scripts as 2.1" checked, the 2.0 RESTlet stored `"616"` like 2.1 ([engine-20-to-21-switch](engine-20-to-21-switch.md)).

## Decision

No rule; `noTrailingZeroDecimalValue` stays dropped (#239). The difference is real, but a source rule can not see it: it depends on the field's type (text, not numeric), which the code does not show, and on any whole number, not on a literal's trailing zeros. In 2.1, the only version this plugin targets (ADR 0004), the stored text is `"616"`, what most code expects. [record-decimal-trailing-zeros](record-decimal-trailing-zeros.md) and [the 2.0 vs 2.1 research page](../../research/suitescript-2-0-vs-2-1.md) point here for the 2.0 side.
