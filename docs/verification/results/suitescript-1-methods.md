# SuiteScript 1.0 method names on 2.1 objects, and `commit()`/`cancel()` on a subrecord

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/suitescript-1-methods.js](../../../verification/probes/suitescript-1-methods.js)
- **Contradictions settled:** none
- **Issue:** [#234](https://github.com/nemchik/biome-plugin-suitescript/issues/234)

## Test

```js
/**
 * Are the SuiteScript 1.0 method names `noSuiteScript1Api` reports undefined
 * on the 2.1 objects, and does `.commit()` or `.cancel()` on a subrecord
 * throw? The upgrade skill maps each 1.0 method to a 2.1 one or to "no
 * equivalent" (references/object-mapping.json, unmapped-apis.md) and says
 * subrecords have no `commit` or `cancel` (breaking-changes.md, "13.
 * Subrecord Scripting"); the type definitions declare none of them. Neither
 * claim had been run (#216's `noSubrecordCommit` is marked unverified).
 *
 * For each 2.1 object it lists which of the 1.0 names exist (`present`), out
 * of how many it checked, rather than one key per name. A customer is the
 * record: it has the `addressbook` sublist whose `addressbookaddress` field is
 * a subrecord. Each record is created in memory and never saved, so nothing
 * is written; `record.create` needs the record's `CREATE` permission even with
 * nothing saved (package guide, Permissions), which makes this a writing
 * probe.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @permission LIST_CUSTJOB CREATE
 * @rule noSuiteScript1Api
 */
define(["N/error", "N/record", "N/runtime", "N/search", "N/ui/serverWidget"], (
    error,
    record,
    runtime,
    search,
    serverWidget,
) => ({
    run() {
        const result = {};
        const t = (key, fn) => {
            try {
                const value = fn();
                result[key] = value === undefined ? "ok" : value;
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
        // The names noSuiteScript1Api reports, grouped by the 1.0 object they came from.
        const recordNames = [
            "commitLineItem",
            "createCurrentLineItemSubrecord",
            "createSubrecord",
            "editCurrentLineItemSubrecord",
            "editSubrecord",
            "findLineItemValue",
            "getAllLineItemFields",
            "getCurrentLineItemValue",
            "getDateTimeValue",
            "getFieldText",
            "getFieldValue",
            "getFieldValues",
            "getLineItemCount",
            "getLineItemField",
            "getLineItemText",
            "getLineItemValue",
            "getMatrixCount",
            "insertLineItem",
            "removeLineItem",
            "selectLineItem",
            "selectNewLineItem",
            "setCurrentLineItemValue",
            "setDateTimeValue",
            "setFieldText",
            "setFieldValue",
            "setLineItemValue",
            "viewSubrecord",
        ];
        const searchNames = [
            "deleteSearch",
            "forEachResult",
            "getFilterExpression",
            "getSearchType",
            "runSearch",
            "saveSearch",
            "setFilterExpression",
            "setRedirectURLToSearch",
            "setRedirectURLToSearchResults",
        ];
        const fieldNames = [
            "setBreakType",
            "setDisplaySize",
            "setDisplayType",
            "setLayoutType",
            "setLinkText",
            "setMandatory",
            "setRichTextHeight",
            "setRichTextWidth",
        ];
        const formNames = [
            "addSubList",
            "addSubTab",
            "getAllSubLists",
            "getSubList",
        ];
        const errorNames = [
            "getCode",
            "getDetails",
            "getInternalId",
            "getStackTrace",
            "getUserEvent",
        ];
        const runtimeNames = [
            "getExecutionContext",
            "getQueueCount",
            "getRoleCenter",
            "getSessionObject",
            "setSessionObject",
        ];
        const present = (object, names) => ({
            checked: names.length,
            present: names.filter((name) => object[name] !== undefined),
        });

        let customer;
        t("record.create customer (not saved)", () => {
            customer = record.create({ isDynamic: false, type: "customer" });
        });
        if (customer) t("Record", () => present(customer, recordNames));
        t("Search", () =>
            present(
                search.create({ columns: ["internalid"], type: "customer" }),
                searchNames,
            ),
        );
        t("serverWidget Form and Field", () => {
            const form = serverWidget.createForm({ title: "probe" });
            const field = form.addField({
                id: "custpage_probe",
                label: "Probe",
                type: serverWidget.FieldType.TEXT,
            });
            return {
                field: present(field, fieldNames),
                form: present(form, formNames),
            };
        });
        t("SuiteScriptError", () =>
            present(
                error.create({ message: "m", name: "SSV_PROBE" }),
                errorNames,
            ),
        );
        t("runtime", () => ({
            module: present(runtime, runtimeNames),
            script: present(runtime.getCurrentScript(), runtimeNames),
            session: present(runtime.getCurrentSession(), runtimeNames),
            user: present(runtime.getCurrentUser(), runtimeNames),
        }));

        // Subrecords: standard mode through the sublist, dynamic mode through the current line.
        const subrecordCalls = (sub, label) => {
            t(`${label}: typeof commit, cancel`, () => ({
                cancel: typeof sub.cancel,
                commit: typeof sub.commit,
            }));
            t(`${label}: commit()`, () => sub.commit());
            t(`${label}: cancel()`, () => sub.cancel());
        };
        if (customer) {
            let sub;
            t("standard: getSublistSubrecord addressbookaddress", () => {
                sub = customer.getSublistSubrecord({
                    fieldId: "addressbookaddress",
                    line: 0,
                    sublistId: "addressbook",
                });
            });
            if (sub) subrecordCalls(sub, "standard subrecord");
        }
        let dynamic;
        t("record.create customer, dynamic (not saved)", () => {
            dynamic = record.create({ isDynamic: true, type: "customer" });
        });
        if (dynamic) {
            let sub;
            t("dynamic: getCurrentSublistSubrecord addressbookaddress", () => {
                dynamic.selectNewLine({ sublistId: "addressbook" });
                sub = dynamic.getCurrentSublistSubrecord({
                    fieldId: "addressbookaddress",
                    sublistId: "addressbook",
                });
            });
            if (sub) subrecordCalls(sub, "dynamic subrecord");
        }
        return result;
    },
}));
```

## Results

```json
{
    "Record": {
        "checked": 27,
        "present": []
    },
    "Search": {
        "checked": 9,
        "present": []
    },
    "SuiteScriptError": {
        "checked": 5,
        "present": []
    },
    "dynamic subrecord: cancel()": null,
    "dynamic subrecord: commit()": null,
    "dynamic subrecord: typeof commit, cancel": {
        "cancel": "function",
        "commit": "function"
    },
    "dynamic: getCurrentSublistSubrecord addressbookaddress": "ok",
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "record.create customer (not saved)": "ok",
    "record.create customer, dynamic (not saved)": "ok",
    "runtime": {
        "module": {
            "checked": 5,
            "present": []
        },
        "script": {
            "checked": 5,
            "present": []
        },
        "session": {
            "checked": 5,
            "present": []
        },
        "user": {
            "checked": 5,
            "present": []
        }
    },
    "serverWidget Form and Field": {
        "field": {
            "checked": 8,
            "present": []
        },
        "form": {
            "checked": 4,
            "present": []
        }
    },
    "standard subrecord: cancel()": "THROWS: TypeError: sub.cancel is not a function",
    "standard subrecord: commit()": "THROWS: TypeError: sub.commit is not a function",
    "standard subrecord: typeof commit, cancel": {
        "cancel": "undefined",
        "commit": "undefined"
    },
    "standard: getSublistSubrecord addressbookaddress": "ok"
}
```

Permissions (the level the probe's execution role held of each key it declared, read in the host):

```json
{
    "LIST_CUSTJOB": "CREATE"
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
        "after": 4950,
        "before": 4960
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

## Explanation

None of the 1.0 method names checked exists on the 2.1 objects: 27 on a Record, 9 on a Search, 5 on a SuiteScriptError, 5 on each `N/runtime` object (module, script, session, user), and 4 on a serverWidget Form and 8 on a Field, all with `present: []`. Calling one would throw a `TypeError`. This is a sample of the names `noSuiteScript1Api` reports, not all of them.

Subrecords differ by mode:

- A standard-mode subrecord (`getSublistSubrecord`) has no `commit` or `cancel`; each call throws `TypeError: sub.commit is not a function` (and `cancel`).
- A dynamic-mode subrecord (`getCurrentSublistSubrecord` on the `addressbookaddress` field) has both as functions, and each returned `null` without an error. What they do there (whether `commit` saves anything) was not tested here. [address-subrecord-commit](address-subrecord-commit.md) later showed that a contact's address is saved with or without `commit`.

The upgrade skill (`references/breaking-changes.md`, "13. Subrecord Scripting": "No cancel/commit") and the type definitions (no such members) are right for standard mode and wrong for dynamic mode.

## Decision

`noSuiteScript1Api` keeps `error`; its source comment cites this page for the names checked.

`noSubrecordCommit` keeps `error` but reports only `.commit()` or `.cancel()` on a subrecord from `getSubrecord` or `getSublistSubrecord` of a record known to be in standard mode (an N/record `create`, `load`, `copy` or `transform` without `isDynamic: true`), and its message now says so (#192, maintainer decision q12). A dynamic-mode subrecord, where both exist, and a record of unknown mode are left alone.
