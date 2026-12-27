# On custom records and a task, a user event has `form` and `request` only in `beforeLoad` and `oldRecord` only after it, and `isNew` is `false` for a record made as a copy

- **NetSuite version:** 2026.2
- **Account type:** sandbox ("Execute SuiteScript 2.x Server Scripts as" 2.0, "Execute SuiteScript 2.0 Server Scripts as 2.1" unchecked; read before and after the first round, not in the sales order round, not changed)
- **Date:** 2026-12-26 (sales order round 2026-12-26 and 2026-12-27)
- **Method:** hand check by an agent with the maintainer's authorization in that session ([ADR 0015](../../adr/0015-agents-run-hand-checks-only-when-the-maintainer-authorizes-them.md)), not a runner probe: one `project:deploy` of a disposable SDF project with SuiteCloud CLI 4.1.1 (two custom record types, a user event, a driver Suitelet and other objects), saves made by the Suitelet and on the record form in Chrome, and the execution log read back with SuiteQL. The sales order round had its own project: a user event and a driver Suitelet
- **Script type:** User Event script (2.1)
- **Contradictions settled:** none
- **Issue:** [#198](https://github.com/nemchik/biome-plugin-suitescript/issues/198), [#199](https://github.com/nemchik/biome-plugin-suitescript/issues/199)
- **Type definitions repo:** its pull request [#467](https://github.com/headintheclouddev/typings-suitescript-2.1/pull/467) says that `isNew` is `false` in `beforeLoad` for a copy, which this check confirms, and in `beforeSubmit` for a create, which this check saw only for a create that began as a copy: for any other create it was `true`, also on a sales order created by a script. How the create that the pull request saw was made is not known

## Test

The user event, deployed on both record types and on `task` (status Testing, log level Audit). It logs what each entry point gets. Its reload cases belong to [before-submit-record-reload](before-submit-record-reload.md).

```js
/**
 * Hand check: what a user event gets in each entry point, and what reloading
 * the record being saved does in beforeSubmit. The record's case field (a
 * task's message) names the reload case.
 *
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define(["N/log", "N/record", "N/runtime"], (log, record, runtime) => {
    const CASE_FIELDS = {
        customrecord_bpsev3_lock: "custrecord_bpsev3_lock_case",
        customrecord_bpsev3_nolock: "custrecord_bpsev3_nolock_case",
        task: "message",
    };
    const NAME_FIELDS = { task: "title" };

    const attempt = (fn) => {
        try {
            return String(fn());
        } catch (e) {
            return `THROWS: ${e.name}: ${e.message}`;
        }
    };
    const kind = (value) => (value === null ? "null" : typeof value);
    const nameOf = (rec) =>
        rec.getValue({ fieldId: NAME_FIELDS[rec.type] || "name" });
    const caseOf = (rec) => rec.getValue({ fieldId: CASE_FIELDS[rec.type] });

    // The script is also deployed on task: leave every other task alone.
    const isOurs = (context) => {
        if (context.newRecord.type !== "task") return true;
        return /^bpsev3 /.test(String(nameOf(context.newRecord)));
    };

    const report = (entry, context) => {
        if (!isOurs(context)) return;
        const rec = context.newRecord;
        log.audit({
            title: `bpsev3 ${entry} ${context.type}`,
            details: JSON.stringify({
                on: rec.type,
                case: attempt(() => caseOf(rec)),
                executionContext: runtime.executionContext,
                inContext: ["form", "request", "newRecord", "oldRecord"].filter(
                    (key) => key in context,
                ),
                form: kind(context.form),
                request: kind(context.request),
                oldRecord: kind(context.oldRecord),
                useForm: attempt(() => typeof context.form.addButton),
                useRequest: attempt(() => typeof context.request.parameters),
                useOldRecord: attempt(() => typeof nameOf(context.oldRecord)),
                newRecordIsNew: attempt(() => rec.isNew),
                oldRecordIsNew: attempt(() => context.oldRecord.isNew),
                hasId: Boolean(rec.id),
            }),
        });
    };

    const RELOADS = {
        load: (type, id) => nameOf(record.load({ type, id })) && "loaded",
        loadsave: (type, id) => {
            const again = record.load({ type, id });
            again.setValue({
                fieldId: NAME_FIELDS[type] || "name",
                value: "bpsev3 by loadsave",
            });
            again.save();
            return "saved";
        },
        submitFields: (type, id) => {
            record.submitFields({
                type,
                id,
                values: {
                    [NAME_FIELDS[type] || "name"]: "bpsev3 by submitFields",
                },
            });
            return "submitted";
        },
        delete: (type, id) => {
            record.delete({ type, id });
            return "deleted";
        },
    };

    return {
        beforeLoad: (context) => report("beforeLoad", context),
        beforeSubmit: (context) => {
            report("beforeSubmit", context);
            if (context.type !== context.UserEventType.EDIT) return;
            if (!isOurs(context)) return;
            const rec = context.newRecord;
            const name = String(caseOf(rec));
            if (!Object.hasOwn(RELOADS, name)) return;
            let outcome;
            try {
                outcome = RELOADS[name](rec.type, rec.id);
            } catch (e) {
                outcome = `THROWS: ${e.name}: ${e.message}`;
                throw e;
            } finally {
                log.audit({
                    title: `bpsev3 reload ${name}`,
                    details: JSON.stringify({ on: rec.type, outcome }),
                });
            }
        },
        afterSubmit: (context) => report("afterSubmit", context),
    };
});
```

The driver Suitelet. `op=events` creates a record, edits it, changes a field with `record.submitFields`, copies it and deletes it:

```js
/**
 * Hand check: saves test records so that the user event runs, and reports how
 * each save ended. Every record it creates has a name starting with bpsev3.
 *
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/query", "N/record", "N/runtime"], (query, record, runtime) => {
    const TYPES = {
        lock: "customrecord_bpsev3_lock",
        nolock: "customrecord_bpsev3_nolock",
    };
    const RELOADS = ["none", "load", "loadsave", "submitFields", "delete"];

    const attempt = (fn) => {
        try {
            return fn();
        } catch (e) {
            return `THROWS: ${e.name}: ${e.message}`;
        }
    };
    const fieldsOf = (type) =>
        type === "task"
            ? { name: "title", case: "message" }
            : {
                  name: "name",
                  case: type.replace("customrecord", "custrecord") + "_case",
              };

    const create = (type, name) => {
        const rec = record.create({ type });
        rec.setValue({ fieldId: fieldsOf(type).name, value: name });
        return rec.save();
    };
    const edit = (type, id, reload) => {
        const rec = record.load({ type, id });
        rec.setValue({ fieldId: fieldsOf(type).case, value: reload });
        rec.save();
        return "saved";
    };
    const after = (type, id) =>
        attempt(() => {
            const rec = record.load({ type, id });
            const fields = fieldsOf(type);
            return {
                name: rec.getValue({ fieldId: fields.name }),
                case: rec.getValue({ fieldId: fields.case }),
            };
        });
    const remove = (type, id) =>
        attempt(() => {
            record.delete({ type, id });
            return "deleted";
        });

    const events = (type) => {
        const out = {};
        const id = create(type, "bpsev3 events");
        out.create = "saved";
        out.edit = attempt(() => edit(type, id, "none"));
        out.submitFields = attempt(() => {
            record.submitFields({
                type,
                id,
                values: { [fieldsOf(type).case]: "inline" },
            });
            return "submitted";
        });
        out.copy = attempt(() => {
            const copy = record.copy({ type, id });
            copy.setValue({
                fieldId: fieldsOf(type).name,
                value: "bpsev3 copy",
            });
            const copyId = copy.save();
            return `saved, then ${remove(type, copyId)}`;
        });
        out.delete = remove(type, id);
        return out;
    };

    const reloads = (type) => {
        const out = {};
        for (const reload of RELOADS) {
            const id = create(type, "bpsev3 original");
            out[reload] = {
                save: attempt(() => edit(type, id, reload)),
                after: after(type, id),
                cleanup: remove(type, id),
            };
        }
        return out;
    };

    // One task, used for every case: delete comes last.
    const task = () => {
        const out = {};
        const id = create("task", "bpsev3 original");
        for (const reload of RELOADS) {
            out[reload] = {
                save: attempt(() => edit("task", id, reload)),
                after: after("task", id),
            };
        }
        out.cleanup = remove("task", id);
        return out;
    };

    const leftovers = () => {
        const count = (sql) =>
            query.runSuiteQL({ query: sql }).asMappedResults()[0].n;
        return {
            lock: count("SELECT COUNT(*) AS n FROM customrecord_bpsev3_lock"),
            nolock: count(
                "SELECT COUNT(*) AS n FROM customrecord_bpsev3_nolock",
            ),
            task: count(
                "SELECT COUNT(*) AS n FROM task WHERE title LIKE 'bpsev3 %'",
            ),
        };
    };

    const OPS = {
        events: (params) => events(TYPES[params.on]),
        reloads: (params) => reloads(TYPES[params.on]),
        task,
        leftovers,
    };

    return {
        onRequest: ({ request, response }) => {
            const { op } = request.parameters;
            let body;
            if (
                runtime.envType !== runtime.EnvType.SANDBOX ||
                !/_SB2$/i.test(runtime.accountId)
            )
                body = "refused: not SB2";
            else if (!Object.hasOwn(OPS, op)) body = "sandbox SB2, unknown op";
            else body = attempt(() => OPS[op](request.parameters));
            response.setHeader({
                name: "Content-Type",
                value: "application/json",
            });
            response.write(JSON.stringify(body));
        },
    };
});
```

One of the record types. The other, `customrecord_bpsev3_nolock`, has `<enableoptimisticlocking>F</enableoptimisticlocking>`:

```xml
<customrecordtype scriptid="customrecord_bpsev3_lock">
  <recordname>bpsev3 lock</recordname>
  <includename>T</includename>
  <enableoptimisticlocking>T</enableoptimisticlocking>
  <customrecordcustomfields>
    <customrecordcustomfield scriptid="custrecord_bpsev3_lock_case">
      <label>bpsev3 case</label>
      <fieldtype>TEXT</fieldtype>
      <storevalue>T</storevalue>
      <displaytype>NORMAL</displaytype>
    </customrecordcustomfield>
  </customrecordcustomfields>
</customrecordtype>
```

Run:

1. `op=events` on both record types.
2. On the form of the first record type in Chrome: create, view, edit, copy and delete. On the second: create and edit.
3. The task of [before-submit-record-reload](before-submit-record-reload.md): a scripted create and edits.

### Sales order round

This user event, on sales orders (status Testing, log level Audit). It logs only what a Suitelet does:

```js
/**
 * Hand check: isNew in each entry point on a sales order; it only logs.
 *
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define(["N/log", "N/runtime"], (log, runtime) => {
    const report = (entry, context) => {
        // Every other sales order is left alone: only the driver Suitelet's saves are logged.
        if (runtime.executionContext !== runtime.ContextType.SUITELET) return;
        const rec = context.newRecord;
        const memo = String(rec.getValue({ fieldId: "memo" }) || "");
        if (memo && !memo.startsWith("bpsev4 ")) return;
        log.audit({
            title: "bpsev4 " + entry + " " + context.type,
            details: JSON.stringify({
                memo,
                isNew: rec.isNew,
                typeofIsNew: typeof rec.isNew,
                hasId: Boolean(rec.id),
                hasOldRecord: Boolean(context.oldRecord),
            }),
        });
    };
    // A failure in this script must not stop the save.
    const safely = (entry) => (context) => {
        try {
            report(entry, context);
        } catch (e) {
            log.error({
                title: "bpsev4 " + entry + " failed",
                details: e.name + ": " + e.message,
            });
        }
    };
    return {
        beforeLoad: safely("beforeLoad"),
        beforeSubmit: safely("beforeSubmit"),
        afterSubmit: safely("afterSubmit"),
    };
});
```

The driver Suitelet was to create one sales order in a script (`record.create`, `setValue`, `setSublistValue`, `save`), edit it, copy it, save the copy and delete both. It took four deploys, and no sales order was ever saved:

1. The deploy was refused: the driver read `record.Type` at module scope (`SUITESCRIPT_API_UNAVAILABLE_IN_DEFINE`).
2. The driver threw a TypeError in its first query, before it created anything. In these two deploys the user event had no `safely`.
3. The run stopped after `beforeLoad`, and the browser lost its answer. The likely cause (inferred) is the class, which the form requires and the driver did not set.
4. With the class set, the run went through `beforeSubmit`, and then NetSuite refused the save, most likely because the customer was an intercompany one (inferred from the message): `IC_TRANSFER_ORDER_NOT_SOURCED_FROM_PO: You must create a purchase order first to transfer intercompany inventory.`

## Results

The members, the same on both record types and on the task wherever the event was logged. "Absent" means that the key is not in the context at all and reads as `undefined`.

| Member      | `beforeLoad`                                     | `beforeSubmit` and `afterSubmit`                                                   |
| ----------- | ------------------------------------------------ | ---------------------------------------------------------------------------------- |
| `form`      | an object, for scripted saves too                | absent                                                                             |
| `request`   | an object on the form, `null` for scripted saves | absent, on the form too                                                            |
| `oldRecord` | absent                                           | `null` on create, a record on edit, on `xedit` (from `submitFields`) and on delete |

`newRecord.isNew`, on both record types and, where logged, on the task:

| Save                      | `beforeLoad`          | `beforeSubmit`     | `afterSubmit`      |
| ------------------------- | --------------------- | ------------------ | ------------------ |
| a new record              | `true` (`create`)     | `true` (`create`)  | `true` (`create`)  |
| a new record, from a copy | `false` (`copy`)      | `false` (`create`) | `false` (`create`) |
| edit                      | `false`               | `false`            | `false`            |
| `submitFields`, delete    | the event did not run | `false`            | `false`            |

The value in brackets is `context.type`. The execution context was `SUITELET` for scripted saves and `USERINTERFACE` on the form.

Three entries as logged, with their titles. A create on the form:

```text
bpsev3 beforeLoad create
{"on":"customrecord_bpsev3_lock","case":"","executionContext":"USERINTERFACE","inContext":["form","request","newRecord"],"form":"object","request":"object","oldRecord":"undefined","useForm":"function","useRequest":"object","useOldRecord":"THROWS: TypeError: Cannot read property 'getValue' of undefined","newRecordIsNew":"true","oldRecordIsNew":"THROWS: TypeError: Cannot read property 'isNew' of undefined","hasId":false}
bpsev3 beforeSubmit create
{"on":"customrecord_bpsev3_lock","case":"none","executionContext":"USERINTERFACE","inContext":["newRecord","oldRecord"],"form":"undefined","request":"undefined","oldRecord":"null","useForm":"THROWS: TypeError: Cannot read property 'addButton' of undefined","useRequest":"THROWS: TypeError: Cannot read property 'parameters' of undefined","useOldRecord":"THROWS: TypeError: Cannot read property 'getValue' of null","newRecordIsNew":"true","oldRecordIsNew":"THROWS: TypeError: Cannot read property 'isNew' of null","hasId":false}
```

And the save of a copy on the form:

```text
bpsev3 beforeSubmit create
{"on":"customrecord_bpsev3_lock","case":"none","executionContext":"USERINTERFACE","inContext":["newRecord","oldRecord"],"form":"undefined","request":"undefined","oldRecord":"null","useForm":"THROWS: TypeError: Cannot read property 'addButton' of undefined","useRequest":"THROWS: TypeError: Cannot read property 'parameters' of undefined","useOldRecord":"THROWS: TypeError: Cannot read property 'getValue' of null","newRecordIsNew":"false","oldRecordIsNew":"THROWS: TypeError: Cannot read property 'isNew' of null","hasId":false}
```

The task's `beforeLoad` on create was not logged: the script leaves every task alone whose title does not start with the check's prefix, and a new task has no title yet.

### On a sales order

Everything the user event logged in the sales order round. Run 3 logged the first entry, and run 4 both:

```text
bpsev4 beforeLoad create
{"memo":"","isNew":true,"typeofIsNew":"boolean","hasId":false,"hasOldRecord":false}
bpsev4 beforeSubmit create
{"memo":"bpsev4 order","isNew":true,"typeofIsNew":"boolean","hasId":false,"hasOldRecord":false}
```

`afterSubmit`, an edit and a copy were not reached.

## Explanation

**The members.** Reading a member of `oldRecord` in `beforeLoad`, or of `form` or `request` in `beforeSubmit` or `afterSubmit`, throws a TypeError every time on the custom records and the task tested, on the form as well as from a script. Two more uses throw only at times: `request` in `beforeLoad` when a script makes the save, and `oldRecord` in `beforeSubmit` and `afterSubmit` on create.

**`isNew`.** It says `true` for a new record in all three entry points, and `false` for one that began as a copy, although `context.type` is `create` when that copy is saved. So a branch on `isNew` treats a saved copy as an edit. On a sales order created by a script it was `true` in `beforeLoad` and `beforeSubmit` too, although the save was then refused. The typings pull request saw `false` in `beforeSubmit` for the create of a sales order; whether that create began as a copy, or was made on the form, is open.

Not tested: on a sales order, `afterSubmit`, an edit, a copy and a save on the form; any other transaction; CSV import, REST, a workflow, the other values of `context.type`, and 2.0 or 2.x.

## Decision

No rule was changed with this page.

- [#198](https://github.com/nemchik/biome-plugin-suitescript/issues/198): each of the three uses failed in every save tested, so the rule can be an `error` ([ADR 0013](../../adr/0013-rule-severity-means-it-breaks-or-it-should-not-be-done.md)).
- [#199](https://github.com/nemchik/biome-plugin-suitescript/issues/199): `isNew` gives the wrong answer for a copy and the right one for other creates seen here. By ADR 0013's test for a check ("only when it is never true for anything it can see") that points to `warn`; the maintainer decides.

## Cleanup

The same deploy created two custom toolsets, whose tools were never called because the AI connector did not show them in that session; they were deleted on Customization > Scripting > Custom Tools. The records were deleted by the check itself, or on the form. The script records with their deployments, the two custom record types, the files and the folder were deleted the same day, by posting each object's own edit form after checking its id and name, and the folder with `N/record`. A SuiteQL query afterwards found no script, deployment, record type, custom field, file, folder or task with the check's prefix. The execution log entries stay. No setting was changed.

In the sales order round, each deploy's script records with their deployments, files and folder were deleted in the same way. There was no order to delete. After the last deploy, a SuiteQL query found nothing with that round's prefix, and no transaction, message or task newer than before it.
