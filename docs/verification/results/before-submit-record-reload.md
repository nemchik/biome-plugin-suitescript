# In `beforeSubmit` of a custom record or a task, loading the record being saved does not affect the save; saving, `submitFields` or deleting it there makes the save fail or loses the change

- **NetSuite version:** 2026.2
- **Account type:** sandbox ("Execute SuiteScript 2.x Server Scripts as" 2.0, "Execute SuiteScript 2.0 Server Scripts as 2.1" unchecked; read before and after, not changed)
- **Date:** 2026-12-26
- **Method:** hand check by an agent with the maintainer's authorization in that session ([ADR 0015](../../adr/0015-agents-run-hand-checks-only-when-the-maintainer-authorizes-them.md)), not a runner probe: one `project:deploy` of a disposable SDF project with SuiteCloud CLI 4.1.1 (two custom record types, a user event, a driver Suitelet and other objects), saves made by the Suitelet and on the record form in Chrome, and the execution log read back with SuiteQL
- **Script type:** User Event script (2.1)
- **Contradictions settled:** none
- **Issue:** [#347](https://github.com/nemchik/biome-plugin-suitescript/issues/347)

Oracle's page on script architecture advises against reloading the record in `beforeSubmit`, and gives "Record has been changed" as the error.

## Test

The user event, the driver Suitelet and the record type are on [user-event-context-members](user-event-context-members.md#test). In `beforeSubmit` of an edit, the user event does what the record's case field names, to the record being saved:

- `load`: `record.load`, nothing more
- `loadsave`: `record.load`, sets the name (a task's title), `save`
- `submitFields`: `record.submitFields` of the name
- `delete`: `record.delete`

It logs how that call ended and lets an error through. The outer save changes only the case field. The driver's `op=reloads` does this with one new record for each case, on a custom record type with optimistic locking on and on one with it off, and `op=task` with one task for all cases. Three cases were also saved on the form in Chrome with locking on, and one with it off.

## Results

The call inside `beforeSubmit` never threw: the log says `loaded`, `saved`, `submitted` or `deleted` in every case. The outer save, made by the Suitelet:

| Case           | Custom record, locking on                                  | Custom record, locking off              | Task                                                 |
| -------------- | ---------------------------------------------------------- | --------------------------------------- | ---------------------------------------------------- |
| `none`         | saved                                                      | saved                                   | saved                                                |
| `load`         | saved                                                      | saved                                   | saved                                                |
| `loadsave`     | throws `CUSTOM_RECORD_COLLISION`; the inner change is kept | saved; **the inner change is lost**     | saved; **the inner change is lost**                  |
| `submitFields` | throws `CUSTOM_RECORD_COLLISION`; the inner change is kept | saved; **the inner change is lost**     | saved; **the inner change is lost**                  |
| `delete`       | throws `CUSTOM_RECORD_COLLISION`; the record is gone       | throws `USER_ERROR`; the record is gone | throws `INSUFFICIENT_PERMISSION`; the record is gone |

The messages:

```text
CUSTOM_RECORD_COLLISION: Unable to save record. Record was change by a different user. Please reload and try again.
USER_ERROR: Items you have requested in the record have been deleted since you retrieved the form
INSUFFICIENT_PERMISSION: Permission Violation: The restrictions on your role deny you access to this record.
```

On the form in Chrome:

- Locking on, `load`: saved.
- Locking on, `submitFields` and `delete`: a page titled "Notice" with "Unable to save record. Record was change by a different user. Please reload and try again." The `submitFields` change was kept, and the deleted record was gone.
- Locking off, `submitFields`: saved, and the inner change was lost.

## Explanation

On the two custom record types and the task, loading the record did nothing to the save. Writing to it did, in one of two ways. Where NetSuite checks for a newer version (a custom record type with `enableoptimisticlocking`), the user's own save is refused, and the inner write stays. Where it does not, the save goes through and the inner change is gone, without an error; the likely reason, inferred, is that the save writes the old value back. "Lost" means that the name read back after the save was the original one, although the outer save had not touched it. The text "Record has been changed" was not seen; the `CUSTOM_RECORD_COLLISION` message means the same.

Not tested: a transaction or any standard record other than a task, a task on the form, `loadsave` on the form, an outer save made with `submitFields`, and `afterSubmit`.

## Decision

No rule was changed with this page. For [#347](https://github.com/nemchik/biome-plugin-suitescript/issues/347) and `noBeforeSubmitRecordReload`:

- `record.submitFields` and `record.delete` on the record being saved failed the save or lost the change in every setup tried, so `error` is right ([ADR 0013](../../adr/0013-rule-severity-means-it-breaks-or-it-should-not-be-done.md)).
- `record.load` alone worked in every setup tried, so the rule's message on it, "is not allowed in beforeSubmit", is wrong for custom records and tasks, and `error` is not supported there: it is a waste at most (`warn`). There, only a `save` of the loaded record breaks. A transaction is not tested.

## Cleanup

The same deploy created two custom toolsets, whose tools were never called because the AI connector did not show them in that session; they were deleted on Customization > Scripting > Custom Tools. The records were deleted by the check itself, or on the form. The script records with their deployments, the two custom record types, the files and the folder were deleted the same day, by posting each object's own edit form after checking its id and name, and the folder with `N/record`. A SuiteQL query afterwards found no script, deployment, record type, custom field, file, folder or task with the check's prefix. The execution log entries stay. No setting was changed.
