# The `custpage` prefix on UI objects added to a form

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** hand check by an agent with the maintainer's authorization: a user event script deployed with SuiteCloud `project:deploy` on a throwaway custom record type, whose form was opened in a browser in create, view and edit mode; a second hand check (2026-12-16, batch 3) the same way for `addSublist`, `addSubtab`, `addCredentialField` and `addSecretKeyField`, in create mode; plus the standalone-form control in the runner's Suitelet probe
- **Script type:** User Event (`beforeLoad`, hand check); Suitelet (probe control)
- **Probe:** [verification/probes/serverwidget-options.js](../../../verification/probes/serverwidget-options.js) (only its two `createForm` control cases; the probe's other cases have their own results page)
- **Contradictions settled:** none
- **Issue:** [#235](https://github.com/nemchik/biome-plugin-suitescript/issues/235) (spec [#192](https://github.com/nemchik/biome-plugin-suitescript/issues/192); runs in [#228](https://github.com/nemchik/biome-plugin-suitescript/issues/228))

Oracle's N/ui/serverWidget page: "When you add a UI object to an existing NetSuite page, to minimize the occurrence of field/object name conflicts, the internal ID that references the object must be prefixed with custpage." `requireCustpagePrefix` checks the `id` given to `context.form.addField`, `addButton`, `addSublist`, `addTab`, `addSubtab`, `addCredentialField` and `addSecretKeyField`.

## Test

### Hand check: an existing record form (`beforeLoad`)

A hand check, not a runner probe. The script was deployed (status Testing) on a throwaway custom record type only. The script logs each case with `log.audit`, and the form was checked in the browser.

```js
/**
 * requireCustpagePrefix (#227 step 4): Oracle says objects added to an
 * existing page "must be prefixed with custpage". A Suitelet's own form cannot
 * test that; a user event's beforeLoad on a record form can. Deploy it on the
 * bps probe custom record type only.
 *
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define(["N/ui/serverWidget"], (ui) => ({
    beforeLoad({ form, type }) {
        const r = { type };
        const t = (k, f) => {
            try {
                r[k] = f();
            } catch (e) {
                r[k] = "THROWS: " + e.name + ": " + e.message;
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
        t(
            "addField custpage_ (control)",
            () =>
                !!form.addField({
                    id: "custpage_probe_ok",
                    label: "Probe OK",
                    type: ui.FieldType.TEXT,
                }),
        );
        t(
            "addField without custpage",
            () =>
                !!form.addField({
                    id: "probe_no_prefix",
                    label: "Probe no prefix",
                    type: ui.FieldType.TEXT,
                }),
        );
        t(
            "addButton without custpage",
            () =>
                !!form.addButton({
                    id: "probe_btn",
                    label: "Probe button",
                    functionName: "probeNoop",
                }),
        );
        t(
            "addTab without custpage",
            () => !!form.addTab({ id: "probe_tab", label: "Probe tab" }),
        );
        log.audit("requireCustpagePrefix probe", JSON.stringify(r));
    },
}));
```

### Hand check 2: the other four adders (`beforeLoad`, create mode)

A hand check, not a runner probe, on a throwaway custom record type in a throwaway SDF project, the form opened in create mode in the browser. Each adder is called with a `custpage_` id (control) and without. The result is written to the page and to the execution log. This is the final version; the first run called the `addSecretKeyField` control before the unprefixed call, and this one after it.

```js
/**
 * Check 8 (#235): addSublist, addSubtab, addCredentialField and
 * addSecretKeyField on a record form with ids without the custpage prefix.
 *
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define(["N/log", "N/runtime", "N/ui/serverWidget"], (log, runtime, ui) => {
    const beforeLoad = (context) => {
        if (runtime.executionContext !== runtime.ContextType.USER_INTERFACE)
            return;
        const form = context.form;
        const r = { mode: context.type };
        const t = (k, f) => {
            try {
                const v = f();
                r[k] = v ? "ok (returned " + typeof v + ")" : String(v);
            } catch (e) {
                r[k] = `THROWS: ${e.name}: ${e.message}`;
            }
        };
        t("addSubtab custpage_bps3tab (control)", () =>
            form.addSubtab({ id: "custpage_bps3tab", label: "bps3 subtab ok" }),
        );
        t("addSubtab bps3tab", () =>
            form.addSubtab({ id: "bps3tab", label: "bps3 subtab no prefix" }),
        );
        t("addSublist custpage_bps3sub (control)", () =>
            form.addSublist({
                id: "custpage_bps3sub",
                type: ui.SublistType.LIST,
                label: "bps3 sublist ok",
            }),
        );
        t("addSublist bps3sub", () =>
            form.addSublist({
                id: "bps3sub",
                type: ui.SublistType.LIST,
                label: "bps3 sublist no prefix",
            }),
        );
        t("addCredentialField custpage_bps3cred (control)", () =>
            form.addCredentialField({
                id: "custpage_bps3cred",
                label: "bps3 cred ok",
                restrictToDomains: "invalid.invalid",
                restrictToScriptIds: "customscript_bps3_ue_form21",
            }),
        );
        t("addCredentialField bps3cred", () =>
            form.addCredentialField({
                id: "bps3cred",
                label: "bps3 cred no prefix",
                restrictToDomains: "invalid.invalid",
                restrictToScriptIds: "customscript_bps3_ue_form21",
            }),
        );
        t("addSecretKeyField bps3key", () =>
            form.addSecretKeyField({
                id: "bps3key",
                label: "bps3 key no prefix",
                restrictToScriptIds: "customscript_bps3_ue_form21",
            }),
        );
        t("addSecretKeyField bps3key2 with restrictToCurrentUser", () =>
            form.addSecretKeyField({
                id: "bps3key2",
                label: "bps3 key2 no prefix",
                restrictToScriptIds: "customscript_bps3_ue_form21",
                restrictToCurrentUser: true,
            }),
        );
        t("addSecretKeyField custpage_bps3key (control)", () =>
            form.addSecretKeyField({
                id: "custpage_bps3key",
                label: "bps3 key ok",
                restrictToScriptIds: "customscript_bps3_ue_form21",
            }),
        );
        log.audit("bps3 check 8", JSON.stringify(r));
        try {
            const f = form.addField({
                id: "custpage_bps3_result",
                label: "bps3 result",
                type: ui.FieldType.INLINEHTML,
            });
            f.defaultValue =
                '<pre id="bps3result">' +
                JSON.stringify(r).replace(/</g, "&lt;") +
                "</pre>";
        } catch (e) {
            log.error("bps3 result field", `${e.name}: ${e.message}`);
        }
    };
    return { beforeLoad };
});
```

### Probe control: a standalone form (`serverWidget.createForm`)

The last two cases of the runner's Suitelet probe [serverwidget-options](../../../verification/probes/serverwidget-options.js), run on the form it builds with `ui.createForm({ title: "probe" })`:

```js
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
    Boolean(form.addButton({ functionName: "f", id: "probe_btn", label: "P" })),
);
```

## Results

### Hand check

In `beforeLoad` on create, view and edit alike:

- `addField custpage_ (control)`: `true`.
- `addField without custpage`, `addButton without custpage` and `addTab without custpage`: each **throws** `SSS_INVALID_FORM_ELEMENT_NAME`, with a message that the id "must be prefixed with \"custpage\", unique, lowercase, ...".
- On the page, only the "Probe OK" field (`custpage_probe_ok`) appears in each mode; no unprefixed field, button or tab.
- The record saved from edit mode with a value in "Probe OK" and no error (the `custpage` value is not stored).

### Hand check 2

In create mode (both runs):

```text
addSubtab custpage_bps3tab (control) => ok (returned object)
addSubtab bps3tab => THROWS: SSS_INVALID_FORM_ELEMENT_NAME: You have entered an invalid form element name. It must be prefixed with "custpage", unique, lowercase, and cannot contain any non-alphanumeric characters (except for the underscore character) in order to be added to the form or sublist.
addSublist custpage_bps3sub (control) => ok (returned object)
addSublist bps3sub => THROWS: SSS_INVALID_FORM_ELEMENT_NAME: (the same message)
addCredentialField custpage_bps3cred (control) => ok (returned object)
addCredentialField bps3cred => THROWS: SSS_INVALID_FORM_ELEMENT_NAME: (the same message)
addSecretKeyField custpage_bps3key (control) => ok (returned object)
addSecretKeyField bps3key => THROWS: com.netledger.common.exceptions.NLUserError: An unexpected SuiteScript error has occurred
addSecretKeyField bps3key2 with restrictToCurrentUser => THROWS: com.netledger.common.exceptions.NLUserError: An unexpected SuiteScript error has occurred
```

The unprefixed secret key field threw the same generic error whether it was called before or after the control, which worked both times. On the page, "bps3 sublist ok", "bps3 cred ok" and "bps3 key ok" appeared and no "no prefix" element did; the empty `custpage` subtab did not show (nothing was placed in it).

Side finding: a `custpage` credential or secret key field added in `beforeLoad` became required on save, also for a server-side `record.create` and `save` in another context (a RESTlet), until the user event was limited to the user interface context ([record-decimal-trailing-zeros-saved](record-decimal-trailing-zeros-saved.md)).

### Probe control

From the Suitelet probe's output (engine report: 2.1):

```json
{
    "createForm: addButton id without custpage": true,
    "createForm: addField id without custpage": true
}
```

## Explanation

On an existing NetSuite page, the prefix is enforced, not advisory: an unprefixed `addField`, `addButton` or `addTab` id throws `SSS_INVALID_FORM_ELEMENT_NAME`, so an uncaught call fails the whole `beforeLoad`. Oracle's "must" is literal. On a standalone form made with `serverWidget.createForm` the same unprefixed ids are accepted, which matches the rule's scope (it checks only `context.form`/`scriptContext.form`) and Oracle's own samples.

The second hand check covers the other four adders, in create mode: an unprefixed `addSublist`, `addSubtab` or `addCredentialField` id throws the same `SSS_INVALID_FORM_ELEMENT_NAME`. An unprefixed `addSecretKeyField` id throws too, but a different, generic error (`NLUserError: An unexpected SuiteScript error has occurred`), which does not name the cause; order and `restrictToCurrentUser` made no difference. So every adder the rule checks throws without the prefix. View and edit modes were not rerun for these four (the first hand check showed no mode difference).

## Decision

`requireCustpagePrefix` moves from `warn` to `error` per [ADR 0013](../../adr/0013-rule-severity-means-it-breaks-or-it-should-not-be-done.md): the code throws. It stays in `recommended`. Its source comment cites this page. After the second hand check (2026-12-16) the claim is verified for all seven adders the rule checks (create mode for the last four), and the diagnostic does not change: the `addSecretKeyField` failure is a generic error, so naming the prefix in the message helps more there. The rule's scope (existing pages only, not `createForm`) is confirmed.
