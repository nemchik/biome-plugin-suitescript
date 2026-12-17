# `serverWidget` requires `addButton` `id` and `addSecretKeyField` `restrictToScriptIds`, and `FieldType.DATETIME` exists but is rejected

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** deployed Suitelet (the suitescript-verify Suitelet host, called by the runner)
- **Probe:** [verification/probes/serverwidget-options.js](../../../verification/probes/serverwidget-options.js)
- **Script type:** Suitelet
- **Contradictions settled:** C-003, C-004
- **Issue:** [#70](https://github.com/nemchik/biome-plugin-suitescript/issues/70)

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
    "FieldType.DATETIMETZ": "DATETIMETZ",
    "List.addColumn 'datetime'": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: datetime",
    "List.addColumn CHECKBOX": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: CHECKBOX",
    "List.addColumn DATETIMETZ": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: DATETIMETZ",
    "List.addColumn SELECT": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: SELECT",
    "List.addColumn TEXT (control)": true,
    "Sublist.addField CHECKBOX": true,
    "addButton with id": true,
    "addButton without id": "THROWS: SSS_MISSING_REQD_ARGUMENT: Form.addButton: Missing a required argument: id",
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

**C-003.** Oracle's method pages are right and the type definitions are wrong. `addButton` without `id` throws `SSS_MISSING_REQD_ARGUMENT: Form.addButton: Missing a required argument: id`, and `addSecretKeyField` without `restrictToScriptIds` throws `SSS_MISSING_REQD_ARGUMENT` for `options.restrictToScriptIds`. With them, both calls work. The probe's form came from `createForm`. A 2016 report to the type definitions project said NetSuite assigns a button id itself, which is why the typings made `id` optional; that did not happen here. A form handed to a user event (`beforeLoad`) was not tested, so whether `addButton` without `id` works there is unverified.

**C-004.** `serverWidget.FieldType.DATETIME` exists at runtime: it is in `Object.keys(FieldType)` and its type is `string` (its value was not printed). The type definitions are wrong to leave it out. `addField` rejects a `'datetime'` type with `SSS_INVALID_TYPE_ARG` and accepts `FieldType.DATETIMETZ`, as Oracle's page says ("you must specify DATETIMETZ"). The probe passed the string `'datetime'`, not `FieldType.DATETIME` itself, so the rejection of that exact member rests on Oracle's statement and this result; no source claims `addField` accepts it.

**`List.addColumn`.** `CHECKBOX`, `SELECT`, `DATETIMETZ` and `'datetime'` throw `SSS_INVALID_TYPE_ARG`, and `TEXT` works, matching Oracle's list of unsupported column types. The other types on that list (`FILE`, `HELP`, `INLINEHTML`, `LABEL`, `MULTISELECT`, `RADIO`) were not called. `Sublist.addField` with `CHECKBOX` works.

**`requireCustpagePrefix` control.** Field and button ids without `custpage` were accepted on a form made with `createForm`. That form is a page of its own, so this does not test the rule's claim about adding to an existing page; that claim belongs to its own verification.

## Decision

- `requireServerWidgetOptions` now also requires `addButton`'s `id` and `addSecretKeyField`'s `restrictToScriptIds`, following Oracle's pages over the type definitions, and stays `error` in `recommended`: leaving either out throws. Its source comment cites this page and notes that a user event form is untested.
- `noUnsupportedServerWidgetFieldType` stays `error` in `recommended`: the types it reports are rejected. Its source comment cites this page.
- An enum-member gap in `scripts/typings-gaps.ts` adds `FieldType.DATETIME` to the generated typings data, as C-008 does for `HashAlg.MD5`, so `noInvalidEnumMember` no longer calls it "not a member"; `noUnsupportedServerWidgetFieldType` reports its use.
- C-003 and C-004 are verified. The type definitions gaps (`id` and `restrictToScriptIds` marked optional, `DATETIME` missing) are drafted as an upstream issue for the maintainer's approval.
