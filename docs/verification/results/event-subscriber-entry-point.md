# SDF deploys an event subscriber that returns `handler` instead of `handle`, but the script fails when its event comes

- **NetSuite version:** 2026.2
- **Account type:** sandbox (the "Execute SuiteScript 2.x Server Scripts as" preferences were not read in this check)
- **Date:** 2026-12-27
- **Method:** hand check by an agent with the maintainer's authorization in that session ([ADR 0015](../../adr/0015-agents-run-hand-checks-only-when-the-maintainer-authorizes-them.md)), not a runner probe: `project:validate` and `project:deploy` of disposable SDF projects with SuiteCloud CLI 4.1.1, one `eventsubscriber` object per project; one record created through the REST record service (the NetSuite AI connector); the script records and the execution log read with SuiteQL
- **Script type:** event subscriber
- **Contradictions settled:** none
- **Issue:** [#268](https://github.com/nemchik/biome-plugin-suitescript/issues/268)

Oracle documents `handle(options)` as the entry point ([Entry Points and API](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/article_9100524954.html)) and says that event subscribers deploy only through SDF ([Event Subscriber Script Type](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/article_8125656702.html)). [nscripttype-value-case](nscripttype-value-case.md) could not show whether NetSuite takes `handle` or refuses another name.

## Test

A script that returns `handle`:

```js
/**
 * Hand check: the entry point of an event subscriber.
 *
 * @NApiVersion 2.1
 * @NScriptType EventSubscriber
 */
define([], () => ({
    async handle(options) {
        log.audit({
            title: "bpsev5 handle ran",
            details: options.context.recordType,
        });
    },
}));
```

One that returns only a wrong name:

```js
/**
 * Hand check: the entry point of an event subscriber.
 *
 * @NApiVersion 2.1
 * @NScriptType EventSubscriber
 */
define([], () => ({
    async handler(options) {
        log.audit({
            title: "bpsev5 handler ran",
            details: options.context.recordType,
        });
    },
}));
```

The object of the first; the second differs only in the names. Both subscribe to one custom record type made for the check, which had no records:

```xml
<eventsubscriber scriptid="custevsub_bpsev5_handle">
  <scriptfilepath>[/SuiteScripts/bpsev5/bpsev5_handle.js]</scriptfilepath>
  <criteria>
    <criterion>
      <domain>RECORD</domain>
      <type>CREATED</type>
      <parameters>
        <parameter>
          <name>RECORDTYPE</name>
          <operator>EQ</operator>
          <value>customrecord_bpsev5_evt</value>
        </parameter>
      </parameters>
    </criterion>
  </criteria>
</eventsubscriber>
```

After both were deployed, one record of that type was created.

## Results

**Validation and deploy.** Both objects passed `project:validate` with 0 errors and 0 warnings, and both were deployed. The last steps for the wrong name:

```text
[ok] Step 18: BEGIN_DEPLOYMENT --- bpsev5
[ok] Step 19: FILE_UPLOAD --- ~/FileCabinet/SuiteScripts/bpsev5/bpsev5_wrong.js
[ok] Step 20: CUSTOM_OBJECT_CREATION --- custevsub_bpsev5_wrong (eventsubscriber)
```

Each got a script record of type `EVENTSUBSCRIBER`, API version 2.1, active, with the script id of the object and `_script` after it (`custevsub_bpsev5_handle_script`).

**Run.** The new record started both scripts. The execution log (`scriptnote`) had one entry for each:

| Script    | Type     | Title                                                             | Detail                                                                                                   |
| --------- | -------- | ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `handle`  | `AUDIT`  | `bpsev5 handle ran`                                               | `CUSTOMRECORD_BPSEV5_EVT`                                                                                |
| `handler` | `SYSTEM` | `SCRIPT_OF_API_VERSION_2X_MUST_IMPLEMENT_A_SCRIPT_TYPE_INTERFACE` | `SuiteScript 2.1 entry point scripts must implement one script type function.` (the message in the JSON) |

**A record type that is not in the account yet is refused.** With the custom record type in the same project as the subscriber, and not yet in the account, validation failed, for the script id in lower case, in upper case and as `[scriptid=...]`:

```text
ERROR: Invalid event subscription criterion: Invalid record type script ID: customrecord_bpsev5_evt
```

After the record type was deployed on its own, the same object passed.

## Explanation

`handle` is the entry point, as Oracle documents, and `options.context.recordType` holds the script id of a custom record type in upper case.

NetSuite does not look for the entry point of an event subscriber when SDF creates its script record, as it does for a Suitelet ([unrunnable-entry-scripts](unrunnable-entry-scripts.md)). It does when the event comes: the script that returns only `handler` then failed, with an entry in the execution log, and the REST call that created the record succeeded. That it failed before any of its functions was called is inferred: the log has the interface error and nothing from the script itself. The refusal of a script with `handle` by Create Script Record in the UI ([nscripttype-value-case](nscripttype-value-case.md)) says nothing about the entry point.

Not tested: a script that returns nothing or `handle` beside another name, an event of a standard record type, `UPDATED` and `DELETED`, and more than one event for the script with the wrong name.

## Decision

No rule was changed with this page. For [#268](https://github.com/nemchik/biome-plugin-suitescript/issues/268):

- `noInvalidEntryPoints` is right to accept `handle`.
- An event subscriber that returns only a wrong name fails, as far as the log shows, before any entry point is called, which would be the third form of unrunnable in [ADR 0016](../../adr/0016-minimal-reports-only-verified-unrunnable-files.md). The deploy does not fail, so the mistake shows only in the execution log. Whether `requireEntryPoint` reports the type is the maintainer's decision.

## Cleanup

The two event subscribers, with their script records, deployments and files, are still in the sandbox: no way to remove them was found. Oracle documents none for an account customization project, and the `eventsubscriber` object has no field to switch one off. Tried as an administrator:

| Attempt                                            | Result                                                                              |
| -------------------------------------------------- | ----------------------------------------------------------------------------------- |
| open the script record or its deployment in the UI | `Page not found` (another script's page opens)                                      |
| `record.load` or `record.delete` of the deployment | `USER_ERROR: Page not found` (other deployments can be deleted this way)            |
| `record.load` with the type `eventsubscriber`      | `INVALID_RCRD_TYPE`                                                                 |
| `record.submitFields` to set the script inactive   | `USER_ERROR: Page not found`                                                        |
| `record.delete` of the script                      | `RECORD_CANNOT_BE_CREATED_OR_DELETED`, as for the other script records of the check |
| `file.delete` of the script file                   | `THIS_RECORD_CANNOT_BE_DELETED_BECAUSE_IT_HAS_DEPENDENT_RECORDS`                    |

What worked was to deploy the same object again with a `handle` that does nothing: a record created afterwards added no entry to either script's log. The record type could be deleted although both subscribers name it, and with it their event cannot come any more. The records and the record type are gone.
