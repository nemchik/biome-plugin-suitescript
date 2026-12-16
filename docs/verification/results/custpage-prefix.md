# The `custpage` prefix on UI objects added to a form

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** hand check by an agent with the maintainer's authorization: a user event script deployed with SuiteCloud `project:deploy` on a throwaway custom record type, whose form was opened in a browser in create, view and edit mode; plus the standalone-form control in the runner's Suitelet probe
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

`addSublist`, `addSubtab`, `addCredentialField` and `addSecretKeyField` on an existing page were not tested. The error names form elements in general, so they likely behave the same, but that is unverified.

## Decision

`requireCustpagePrefix` moves from `warn` to `error` per [ADR 0013](../../adr/0013-rule-severity-means-it-breaks-or-it-should-not-be-done.md): the code throws. It stays in `recommended`. Its source comment cites this page and notes that the four untested adders are unverified. The rule's scope (existing pages only, not `createForm`) is confirmed.
