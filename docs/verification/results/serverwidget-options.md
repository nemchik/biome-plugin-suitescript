# `serverWidget` requires `addButton` `id` and `addSecretKeyField` `restrictToScriptIds`, and `FieldType.DATETIME` exists but is rejected

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** deployed Suitelet (the suitescript-verify Suitelet host, called by the runner)
- **Probe:** [verification/probes/serverwidget-options.js](../../../verification/probes/serverwidget-options.js)
- **Script type:** Suitelet
- **Contradictions settled:** C-003, C-004
- **Issue:** [#70](https://github.com/nemchik/biome-plugin-suitescript/issues/70), [#192](https://github.com/nemchik/biome-plugin-suitescript/issues/192)

The probe first ran in #228. For the second probe batch of #192 (2026-12-16) it gained `FieldType.DATETIME` itself (its value, `addField` with it and `List.addColumn` with it); the Test and Results below are that run's, and every case the first run had gave the same result. A hand check of `addButton` on a user event form (q5, below) ran the same day.

## Test

```js
/**
 * #70: Oracle's method pages make `addButton`'s `id` and `addSecretKeyField`'s
 * `restrictToScriptIds` required; the type definitions make them optional
 * (C-003). Oracle says `DATETIME` is not supported with `addField`, but the
 * type definitions have no `FieldType.DATETIME` (C-004). `List.addColumn`
 * refuses some field types. The form is built and never written, so the probe
 * returns its result (wrapped mode). The unprefixed ids at the end are a
 * control for requireCustpagePrefix: a form made with `createForm` is a page
 * of its own, so they do not test the rule's claim about an existing page.
 *
 * @NApiVersion 2.1
 * @scriptType Suitelet
 * @contradiction C-003
 * @contradiction C-004
 * @rule requireServerWidgetOptions
 * @rule noUnsupportedServerWidgetFieldType
 * @rule requireCustpagePrefix
 */
define(["N/ui/serverWidget"], (ui) => ({
    run() {
        const result = {};
        const t = (key, fn) => {
            try {
                result[key] = fn();
            } catch (e) {
                result[key] = `THROWS: ${e.name}: ${e.message}`;
            }
        };
        // Engine report: docs/verification/automation.md, "Engine report".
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
        const form = ui.createForm({ title: "probe" });

        // C-003
        t("addButton with id", () =>
            Boolean(
                form.addButton({
                    functionName: "f",
                    id: "custpage_b1",
                    label: "B1",
                }),
            ),
        );
        t("addButton without id", () =>
            Boolean(form.addButton({ functionName: "f", label: "B2" })),
        );
        t("addSecretKeyField with restrictToScriptIds", () =>
            Boolean(
                form.addSecretKeyField({
                    id: "custpage_s1",
                    label: "S1",
                    restrictToScriptIds: ["customscript_probe"],
                }),
            ),
        );
        t("addSecretKeyField without restrictToScriptIds", () =>
            Boolean(form.addSecretKeyField({ id: "custpage_s2", label: "S2" })),
        );

        // C-004
        t("typeof FieldType.DATETIME", () => typeof ui.FieldType.DATETIME);
        t("FieldType.DATETIMETZ", () => ui.FieldType.DATETIMETZ);
        t("FieldType keys", () => Object.keys(ui.FieldType).sort());
        // The member itself, not the string 'datetime' (#231): if it exists,
        // what it holds and what addField and addColumn do with it.
        t("FieldType.DATETIME", () => ({
            typeof: typeof ui.FieldType.DATETIME,
            value: String(ui.FieldType.DATETIME),
        }));
        t("addField FieldType.DATETIME", () =>
            Boolean(
                form.addField({
                    id: "custpage_dt_member",
                    label: "x",
                    type: ui.FieldType.DATETIME,
                }),
            ),
        );
        t("addField type 'datetime'", () =>
            Boolean(
                form.addField({
                    id: "custpage_d1",
                    label: "D1",
                    type: "datetime",
                }),
            ),
        );
        t("addField FieldType.DATETIMETZ", () =>
            Boolean(
                form.addField({
                    id: "custpage_d2",
                    label: "D2",
                    type: ui.FieldType.DATETIMETZ,
                }),
            ),
        );
        t("Sublist.addField CHECKBOX", () =>
            Boolean(
                form
                    .addSublist({
                        id: "custpage_l1",
                        label: "L",
                        type: ui.SublistType.LIST,
                    })
                    .addField({
                        id: "custpage_c1",
                        label: "C",
                        type: ui.FieldType.CHECKBOX,
                    }),
            ),
        );

        // List.addColumn: Oracle says CHECKBOX, DATETIME, DATETIMETZ, FILE, HELP,
        // INLINEHTML, LABEL, MULTISELECT, SELECT and RADIO are not supported.
        const list = ui.createList({ title: "probe list" });
        t("List.addColumn TEXT (control)", () =>
            Boolean(
                list.addColumn({
                    id: "custpage_t",
                    label: "T",
                    type: ui.FieldType.TEXT,
                }),
            ),
        );
        t("List.addColumn CHECKBOX", () =>
            Boolean(
                list.addColumn({
                    id: "custpage_cb",
                    label: "CB",
                    type: ui.FieldType.CHECKBOX,
                }),
            ),
        );
        t("List.addColumn DATETIMETZ", () =>
            Boolean(
                list.addColumn({
                    id: "custpage_dt",
                    label: "DT",
                    type: ui.FieldType.DATETIMETZ,
                }),
            ),
        );
        t("List.addColumn 'datetime'", () =>
            Boolean(
                list.addColumn({
                    id: "custpage_d",
                    label: "D",
                    type: "datetime",
                }),
            ),
        );
        t("List.addColumn FieldType.DATETIME", () =>
            Boolean(
                list.addColumn({
                    id: "custpage_dt_member",
                    label: "x",
                    type: ui.FieldType.DATETIME,
                }),
            ),
        );
        t("List.addColumn SELECT", () =>
            Boolean(
                list.addColumn({
                    id: "custpage_sel",
                    label: "S",
                    type: ui.FieldType.SELECT,
                }),
            ),
        );

        // Control for requireCustpagePrefix on a standalone form.
        t("createForm: addField id without custpage", () =>
            Boolean(
                form.addField({
                    id: "probe_plain",
                    label: "P",
                    type: ui.FieldType.TEXT,
                }),
            ),
        );
        t("createForm: addButton id without custpage", () =>
            Boolean(
                form.addButton({
                    functionName: "f",
                    id: "probe_btn",
                    label: "P",
                }),
            ),
        );
        return result;
    },
}));
```

## Results

```json
{
    "FieldType keys": [
        "CHECKBOX",
        "CURRENCY",
        "DATE",
        "DATETIME",
        "DATETIMETZ",
        "EMAIL",
        "FILE",
        "FLOAT",
        "HELP",
        "IMAGE",
        "INLINEHTML",
        "INTEGER",
        "LABEL",
        "LONGTEXT",
        "MULTISELECT",
        "PASSWORD",
        "PERCENT",
        "PHONE",
        "RADIO",
        "RICHTEXT",
        "SELECT",
        "TEXT",
        "TEXTAREA",
        "TIMEOFDAY",
        "URL"
    ],
    "FieldType.DATETIME": {
        "typeof": "string",
        "value": "DATETIME"
    },
    "FieldType.DATETIMETZ": "DATETIMETZ",
    "List.addColumn 'datetime'": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: datetime",
    "List.addColumn CHECKBOX": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: CHECKBOX",
    "List.addColumn DATETIMETZ": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: DATETIMETZ",
    "List.addColumn FieldType.DATETIME": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: DATETIME",
    "List.addColumn SELECT": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: SELECT",
    "List.addColumn TEXT (control)": true,
    "Sublist.addField CHECKBOX": true,
    "addButton with id": true,
    "addButton without id": "THROWS: SSS_MISSING_REQD_ARGUMENT: Form.addButton: Missing a required argument: id",
    "addField FieldType.DATETIME": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: DATETIME",
    "addField FieldType.DATETIMETZ": true,
    "addField type 'datetime'": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: datetime",
    "addSecretKeyField with restrictToScriptIds": true,
    "addSecretKeyField without restrictToScriptIds": "THROWS: SSS_MISSING_REQD_ARGUMENT: Form.addSecretKeyField: Missing a required argument: options.restrictToScriptIds",
    "createForm: addButton id without custpage": true,
    "createForm: addField id without custpage": true,
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "typeof FieldType.DATETIME": "string"
}
```

Usage (governance units remaining before and after the run; information only, never part of the expected output):

```json
{
    "RESTlet": {
        "after": 4990,
        "before": 5000
    },
    "Suitelet": {
        "after": 1000,
        "before": 1000
    }
}
```

## Explanation

**C-003.** Oracle's method pages are right and the type definitions are wrong. `addButton` without `id` throws `SSS_MISSING_REQD_ARGUMENT: Form.addButton: Missing a required argument: id`, and `addSecretKeyField` without `restrictToScriptIds` throws `SSS_MISSING_REQD_ARGUMENT` for `options.restrictToScriptIds`. With them, both calls work. The probe's form came from `createForm`. A 2016 report to the type definitions project said NetSuite assigns a button id itself, which is why the typings made `id` optional; that did not happen here. A form handed to a user event (`beforeLoad`) behaves the same (hand check below).

**C-004.** `serverWidget.FieldType.DATETIME` exists at runtime: it is in `Object.keys(FieldType)`, and its value is the string `"DATETIME"`. The type definitions are wrong to leave it out. `addField` rejects it, both as `FieldType.DATETIME` and as the string `'datetime'`, with `SSS_INVALID_TYPE_ARG`, and accepts `FieldType.DATETIMETZ`, as Oracle's page says ("you must specify DATETIMETZ").

**`List.addColumn`.** `CHECKBOX`, `SELECT`, `DATETIMETZ`, `FieldType.DATETIME` and `'datetime'` throw `SSS_INVALID_TYPE_ARG`, and `TEXT` works, matching Oracle's list of unsupported column types. The other types on that list (`FILE`, `HELP`, `INLINEHTML`, `LABEL`, `MULTISELECT`, `RADIO`) were not called. `Sublist.addField` with `CHECKBOX` works.

**`requireCustpagePrefix` control.** Field and button ids without `custpage` were accepted on a form made with `createForm`. That form is a page of its own, so this does not test the rule's claim about adding to an existing page; that claim belongs to its own verification.

**`addButton` on a user event form (hand check, q5).** A 2.1 user event script on a disposable custom record type, deployed with SDF, called `form.addButton` in `beforeLoad` without an `id` and then with `id: "custpage_b"`, and wrote the outcome to an inline HTML field and the execution log. This was a hand check in the sandbox (SDF `project:deploy`, then the record opened in the browser in create, view and edit), not a runner probe. The result was the same in all three modes:

```json
{
    "mode": "create",
    "noId": {
        "ok": false,
        "name": "SSS_MISSING_REQD_ARGUMENT",
        "message": "Form.addButton: Missing a required argument: id",
        "type": "error.SuiteScriptError"
    },
    "withId": { "ok": true, "value": "{\"label\":\"B2\"}" }
}
```

Without `id`, `addButton` threw `SSS_MISSING_REQD_ARGUMENT: Form.addButton: Missing a required argument: id`, and no button appeared. With the id, the button appeared with the DOM id `custpage_b` (in view and edit also `secondarycustpage_b`, the bottom button bar). The returned Button object's `id` property was `undefined`: only `label` was set. The record saved normally. The script:

```js
/**
 * q5: form.addButton without an id, in create, edit and view.
 *
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define(["N/log", "N/ui/serverWidget"], (log, serverWidget) => {
    const attempt = (fn) => {
        try {
            const value = fn();
            return {
                ok: true,
                value: value === undefined ? "undefined" : String(value),
            };
        } catch (e) {
            return {
                ok: false,
                name: e.name,
                message: e.message,
                type: e.type,
            };
        }
    };
    const beforeLoad = (context) => {
        const form = context.form;
        const result = { mode: context.type };
        result.noId = attempt(() => {
            const button = form.addButton({ label: "B", functionName: "f" });
            return button
                ? JSON.stringify({ id: button.id, label: button.label })
                : button;
        });
        result.withId = attempt(() => {
            const button = form.addButton({
                id: "custpage_b",
                label: "B2",
                functionName: "f",
            });
            return button
                ? JSON.stringify({ id: button.id, label: button.label })
                : button;
        });
        log.debug("q5 addButton", JSON.stringify(result));
        try {
            const field = form.addField({
                id: "custpage_q5_result",
                label: "q5 result",
                type: serverWidget.FieldType.INLINEHTML,
            });
            field.defaultValue =
                '<pre id="q5result">' +
                JSON.stringify(result).replace(/</g, "&lt;") +
                "</pre>";
        } catch (e) {
            log.error("q5 result field", e.name + ": " + e.message);
        }
    };
    return { beforeLoad };
});
```

## Decision

- `requireServerWidgetOptions` now also requires `addButton`'s `id` and `addSecretKeyField`'s `restrictToScriptIds`, following Oracle's pages over the type definitions, and stays `error` in `recommended`: leaving either out throws. Its source comment cites this page, for a `createForm` form and a user event form alike.
- `noUnsupportedServerWidgetFieldType` stays `error` in `recommended`: the types it reports are rejected, `FieldType.DATETIME` itself included. Its source comment cites this page.
- An enum-member gap in `scripts/typings-gaps.ts` adds `FieldType.DATETIME` to the generated typings data, as C-008 does for `HashAlg.MD5`, so `noInvalidEnumMember` no longer calls it "not a member"; `noUnsupportedServerWidgetFieldType` reports its use.
- C-003 and C-004 are verified. The type definitions gaps (`id` and `restrictToScriptIds` marked optional, `DATETIME` missing) are drafted as an upstream issue for the maintainer's approval.
