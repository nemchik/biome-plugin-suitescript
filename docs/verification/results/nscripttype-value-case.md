# `@NScriptType` value case, and the 2.1 script types NetSuite accepts, in SDF and the File Cabinet

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16; second round 2026-12-20 (below); note on `EventSubscriber` 2026-12-23, no new test
- **Method:** hand check, not a runner probe: SDF `project:validate` and `project:deploy` of a disposable project (one script object per file), then File Cabinet upload and Customization > Scripting > Scripts > New > Create Script Record in the browser; the created script records read back with SuiteQL
- **Script type:** every 2.1 entry point script type, and the plug-in types Oracle lists
- **Contradictions settled:** C-041 (corrected), C-033
- **Issue:** [#192](https://github.com/nemchik/biome-plugin-suitescript/issues/192), [#257](https://github.com/nemchik/biome-plugin-suitescript/issues/257) (second round), [#268](https://github.com/nemchik/biome-plugin-suitescript/issues/268) (note on `EventSubscriber`)

The account preference "Execute SuiteScript 2.x Server Scripts as" was 2.0, with "Execute SuiteScript 2.0 Server Scripts as 2.1" unchecked; every file is tagged `@NApiVersion 2.1`. Script deployments were status Testing, log level Debug. Everything the check created (script records, deployments, files, a folder and a custom record type) was deleted afterwards, and SuiteQL found none of it left.

## Test

Each type was written three ways: `c`, the canonical value (the spelling on Oracle's "SuiteScript 2.1 JSDoc Tags" page, or the SDF template's for a type that page leaves out); `l`, all lower case; `u`, all upper case. Every file has a minimal entry point:

```js
/**
 * q9: script type value case (lower case).
 *
 * @NApiVersion 2.1
 * @NScriptType VALUE
 */
define([], () => ({
    BODY,
}));
```

`VALUE` is the canonical, lower-cased or upper-cased value. `BODY` per type: Suitelet `onRequest: (context) => context.response.write("ok")`; Restlet `get: () => "ok"`; ClientScript `pageInit: () => {}`; UserEventScript `beforeLoad: () => {}`; ScheduledScript `execute: () => {}`; MapReduceScript `getInputData: () => [], map: () => {}`; MassUpdateScript `each: () => {}`; Portlet `render: (params) => { params.portlet.title = "t"; params.portlet.html = "ok"; }`; WorkflowActionScript `onAction: () => "ok"`; BundleInstallationScript `afterInstall: () => {}`; SDFInstallationScript `run: () => {}`; CustomRecordActionScript `isQualified: () => {}, executeAction: () => {}`; CustomGLPlugin `customizeGlImpact: () => {}`; EmailCapturePlugin `process: () => {}`; PluginTypeImpl `doTheMagic: () => 1` (an alternate implementation `doTheMagic: () => 2`); DatasetBuilderPlugin `createDataset: () => {}`; WorkbookBuilderPlugin `createWorkbook: () => {}`; EventSubscriber `handle: () => {}`; SpaServerScript `initializeSpa: () => {}`; every other type `x: () => {}`.

**SDF path.** One script object per file (user event, client, mass update and workflow action scripts deployed to a disposable custom record type; the portlet of type HTML; a custom plug-in type with the method `doTheMagic` and an alternate implementation pointing at the canonical one). The manifest required `SERVERSIDESCRIPTING` and `CUSTOMGLLINES`. Validation, then deploy; SDF stops creating objects at the first failure, so the `l` and `u` Email Capture variants were deployed one per run.

**UI path.** Each file uploaded through the File Cabinet's New File form, then submitted on the Upload Script File page with Create Script Record: the type NetSuite picks is the script page it redirects to. Two files (the `l` and `u` Suitelets) were also saved as script records from that page. Two controls show that upload validation runs on this path: a file tagged `@NScriptType Suitelet` whose only entry point is `beforeLoad`, and one tagged `@NScriptType Bogus`.

**The first run, and why it was discarded.** The first SDF run's files had a description line that mentioned the tag (` * q9: @NScriptType value case (canonical).`) above the real one. All 48 objects, the canonical ones included, failed validation:

```text
ERROR: The @NScriptType in the SuiteScripts/probe192b/bps2_t_bi_c.js script must be set to one of the following values: bundleinstallationscript
```

The files were rewritten without the mention (the template above) and everything below comes from the clean run.

**Runtime spot check.** The `c`, `l` and `u` Suitelets and RESTlets were called from the browser (same-origin fetch). The `c`, `l` and `u` client and user event scripts, deployed on the custom record type, were loaded in create, view and edit; their entry points do nothing, so this shows only that they load.

## Results

**SDF validation** passed every `c`, `l` and `u` object of all 16 object kinds, except the custom record action scripts (all three: `The Custom Record Action feature is not enabled in this account.`).

**SDF creation** (`script.scripttype` read back with SuiteQL; `apiversion` 2.1 for all):

| Type (canonical value)                                     | SDF object               | c       | l       | u       | `scripttype`       |
| ---------------------------------------------------------- | ------------------------ | ------- | ------- | ------- | ------------------ |
| Suitelet                                                   | suitelet                 | created | created | created | SCRIPTLET          |
| Restlet                                                    | restlet                  | created | created | created | RESTLET            |
| ClientScript                                               | clientscript             | created | created | created | CLIENT             |
| UserEventScript                                            | usereventscript          | created | created | created | USEREVENT          |
| ScheduledScript                                            | scheduledscript          | created | created | created | SCHEDULED          |
| MapReduceScript                                            | mapreducescript          | created | created | created | MAPREDUCE          |
| MassUpdateScript                                           | massupdatescript         | created | created | created | MASSUPDATE         |
| Portlet                                                    | portlet                  | created | created | created | PORTLET            |
| WorkflowActionScript                                       | workflowactionscript     | created | created | created | ACTION             |
| BundleInstallationScript                                   | bundleinstallationscript | created | created | created | BUNDLEINSTALLATION |
| SDFInstallationScript                                      | sdfinstallationscript    | created | created | created | SDFINSTALLATION    |
| CustomGLPlugin                                             | customglplugin           | created | created | created | CUSTOMGLLINES      |
| PluginTypeImpl (the plug-in type's default implementation) | plugintype               | created | created | created | PLUGINTYPE         |
| PluginTypeImpl (an alternate implementation)               | pluginimplementation     | created | created | created | PLUGINTYPEIMPL     |
| EmailCapturePlugin                                         | emailcaptureplugin       | failed  | failed  | failed  | -                  |
| CustomRecordActionScript                                   | customrecordactionscript | not run | not run | not run | -                  |

Email Capture failed at custom object creation in every case (validation had passed). The `c` message; `l` and `u` differ only in the quoted value (`emailcaptureplugin`, `EMAILCAPTUREPLUGIN`):

```text
Failed to validate script file: Unsupported script type "EmailCapturePlugin" provided for @NScriptType.  Supported script types for SuiteScript Version 2.1 are [[SCHEDULED, CLIENT, MAPREDUCE, SCRIPTLET, RESTLET, USEREVENT, SDFINSTALLATION, TESTPLUGIN, BUNDLEINSTALLATION, PORTLET, MASSUPDATE, PLUGINTYPEIMPL, ACTION, DATASETBUILDER, WORKBOOKBUILDER, RECORDACTION, EXAMPLE, SPASERVERSCRIPT, FIPARSER, FICONNECTIVITY, OCRPLUGIN, CUSTOMGLLINES, TAXCALCULATION, CUSTOMTOOL, PAYMENTGATEWAY, EVENTSUBSCRIBER]].
```

**Runtime spot check.** Every Suitelet and RESTlet (`c`, `l`, `u`) answered "ok" with HTTP 200, and the record pages loaded without error with the client and user event scripts in create, view and edit.

**UI path.** The controls: the Suitelet-tagged file with only `beforeLoad` was not saved (`Script file includes @NScriptType Suitelet; this script type cannot be used to usereventscript.`), and the `Bogus` file was not saved (`Failed to validate script file: Unsupported script type "Bogus" provided for @NScriptType. Supported script types for SuiteScript Version 2.1 are [[...]]`, the same list as above).

| Type value (canonical spelling)                | Upload c / l / u | Create Script Record c / l / u                                                           |
| ---------------------------------------------- | ---------------- | ---------------------------------------------------------------------------------------- |
| Suitelet                                       | saved x3         | SCRIPTLET x3 (`l` and `u` also saved as script records: type Suitelet, `apiversion` 2.1) |
| Restlet                                        | saved x3         | RESTLET x3                                                                               |
| ClientScript                                   | saved x3         | CLIENT x3                                                                                |
| UserEventScript                                | saved x3         | USEREVENT x3                                                                             |
| ScheduledScript                                | saved x3         | SCHEDULED x3                                                                             |
| MapReduceScript                                | saved x3         | MAPREDUCE x3                                                                             |
| MassUpdateScript                               | saved x3         | MASSUPDATE x3                                                                            |
| Portlet                                        | saved x3         | PORTLET x3                                                                               |
| WorkflowActionScript                           | saved x3         | ACTION x3                                                                                |
| BundleInstallationScript                       | saved x3         | BUNDLEINSTALLATION x3                                                                    |
| SDFInstallationScript                          | saved x3         | SDFINSTALLATION x3                                                                       |
| CustomGLPlugin                                 | saved x3         | CUSTOMGLLINES x3                                                                         |
| PluginTypeImpl                                 | saved x3         | PLUGINTYPEIMPL x3                                                                        |
| DatasetBuilderPlugin                           | saved x3         | DATASETBUILDER x3                                                                        |
| WorkbookBuilderPlugin                          | saved x3         | WORKBOOKBUILDER x3                                                                       |
| FiConnectivityPlugin (placeholder entry point) | saved x3         | FICONNECTIVITY x3                                                                        |
| FiParserPlugin (placeholder entry point)       | saved x3         | FIPARSER x3                                                                              |
| TaxCalculationPlugin (placeholder entry point) | saved x3         | TAXCALCULATION x3                                                                        |
| PaymentGatewayPlugin (placeholder entry point) | saved x3         | PAYMENTGATEWAY x3                                                                        |
| SpaServerScript                                | saved x3         | x3 redirected to the SPA page, not the script page: recognised as an SPA server script   |
| CustomRecordActionScript                       | saved x3         | x3 `The Custom Record Action feature is not enabled in this account.`                    |
| EventSubscriber (entry point `handle`)         | saved x3         | x3 `SuiteScript 2.1 entry point scripts must implement one script type function.`        |
| CustomTool (placeholder entry point)           | saved x3         | x3 `An unexpected error has occurred.`                                                   |
| EmailCapturePlugin                             | not saved x3     | -                                                                                        |
| ConsolidatedRateAdjustorPlugin                 | not saved x3     | -                                                                                        |
| PromotionsPlugin                               | not saved x3     | -                                                                                        |
| ShippingPartnersPlugin                         | not saved x3     | -                                                                                        |
| BankStatementParserPlugin (a guessed spelling) | not saved x3     | -                                                                                        |

Every file not saved was refused with `Failed to validate script file: Unsupported script type "<the value as written>" provided for @NScriptType. Supported script types for SuiteScript Version 2.1 are [[...]]`, the same list as SDF's.

## Explanation

**The value is not case-sensitive (C-041).** In no type did the canonical, lower-case and upper-case values behave differently, on either path: SDF validation and creation, File Cabinet upload, Create Script Record, and saving a script record in the UI. Oracle's lower-case `plugintypeimpl` (its SDK plug-in template and custom plug-in samples) works, as do `PluginTypeImpl` and `PLUGINTYPEIMPL`. Oracle's "SuiteScript 2.1 Anatomy of a Script" ("The value isn't case sensitive") is right.

**SDF reads the first `@NScriptType` in the block.** The discarded first run shows it: a description line that mentions `@NScriptType` mid-sentence is read as the tag, and the real tag below it is ignored. The error names the expected value in lower case (`must be set to one of the following values: suitelet`), which hides the cause. The same artifact produced the earlier "SDF rejects `suitelet`" result in [sdf-validate-tags](sdf-validate-tags.md), which is corrected.

**Four values Oracle lists for 2.1 are rejected (C-033).** `EmailCapturePlugin`, `ConsolidatedRateAdjustorPlugin`, `PromotionsPlugin` and `ShippingPartnersPlugin` are on Oracle's "SuiteScript 2.1 JSDoc Tags" page, but upload refuses each as an unsupported 2.1 script type, in every case, and SDF refuses `EmailCapturePlugin` at creation. NetSuite's own list of supported 2.1 types (the internal names in the message) has no Email Capture, Consolidated Rate Adjustor, Promotions or Shipping Partners entry. Oracle's "Available Core Plug-ins" table lists Email Capture as SuiteScript 1.0 only, which this agrees with. A 2.1 Custom GL Lines plug-in, also 1.0-only in that table, is accepted (as [sdf-validate-tags](sdf-validate-tags.md) found).

**The message holds two lists (note added 2026-12-20, #257).** The messages above are quoted only up to the first list. For a value outside NetSuite's tag value list, as `N/file` save ([library-load-tags-and-modules](library-load-tags-and-modules.md)) and File Cabinet upload ([spa-client-script-type](spa-client-script-type.md)) gave it in the same account and release, the message goes on: `%n%nInvalid JSDoc tag value; valid values are: @NScriptType [promotionsplugin, ..., emailcaptureplugin, ...]`. The first list, `Supported script types for SuiteScript Version 2.1 are [[...]]`, holds NetSuite's internal type names for 2.1; the second holds the `@NScriptType` values the tag validator knows (apparently in any version; unverified), and names all four values above and `bankstatementparserplugin` (so the guessed spelling is one NetSuite knows, and refuses for 2.1). The two lists do not conflict: these five values are in the second list, none of their types is in the first, and each was refused in a 2.1 file. The second round below tried the other values in the second list with no obvious type in the first (`advancedrevrecplugin`, `bankconnectivityplugin`, `platformextensionplugin`, `webapplication`), and found that a value in the second list gets only the first list, on upload and at SDF deploy. `NETSUITE_SCRIPT_TYPE_VALUES` in `src/lib/script-types.ts` is the second list.

NetSuite's list also names types no Oracle page gives a value for: `TESTPLUGIN`, `EXAMPLE` and `OCRPLUGIN`. Which `@NScriptType` values map to them was not tried.

**Not tested, and why.**

- `CustomRecordActionScript` beyond upload: the Custom Record Action feature is off in this sandbox, and turning on an account feature was not authorised.
- `EventSubscriber` and `CustomTool` beyond type recognition: the upload validator recognised every spelling of every type it accepted, these included, so the value case question is answered for them. Oracle says an event subscriber needs an `eventsubscriber` SDF object, which was not tried, and a custom tool probably needs a tool object, so no script record was made and nothing ran (corrected 2026-12-23, see [the note on `EventSubscriber`](#note-2026-12-23-268-the-eventsubscriber-entry-point)).
- The plug-in types given a placeholder entry point (FI connectivity, FI parser, tax calculation, payment gateway) were taken only as far as Create Script Record: no SDF object, no saved record, no run.
- No plug-in or installation script was run, and the SDF path was not run for the dataset and workbook builder, FI, tax and payment gateway plug-ins; the UI path covers their value case.

## Decision

- C-041 is verified the other way round from its first result: the value is case-insensitive in SDF and in the UI. `requireScriptType` keeps matching values without regard to case.
- `requireScriptType` reports a second `@NScriptType` in the same JSDoc block, saying SDF uses the first: `error` when the values differ, `warn` when the second repeats the first (#192, maintainer decision 4). A mention of `@NScriptType` inside a description is read as the tag by SDF, and by the rule.
- C-033 is extended: `requireScriptType` no longer accepts `EmailCapturePlugin`, `ConsolidatedRateAdjustorPlugin`, `PromotionsPlugin` or `ShippingPartnersPlugin` (#192, maintainer decision 3). `CustomGLPlugin` stays valid.
- `CustomRecordActionScript`, `EventSubscriber` and `CustomTool` are recorded as not tested beyond type recognition, for the reasons above (#192, maintainer decision 7); they stay valid values.
- `requireEntryPoint` (`minimal`) does not report a file of type `EventSubscriber` (SDF deploys one with a wrong entry point name, tested later: [event-subscriber-entry-point](event-subscriber-entry-point.md); reason corrected 2026-12-23, see [the note](#note-2026-12-23-268-the-eventsubscriber-entry-point)), `CustomRecordActionScript` or `SpaServerScript` (no script record made), or a plug-in type (plug-ins with a placeholder entry point got past Create Script Record, so NetSuite may not check their names); `entryPoints` keeps them (#257).

## Second round, 2026-12-20 (#257)

**Why.** `noUnsupportedScriptType` (`minimal`) reports a value only when NetSuite refuses it for 2.1 on every path, and the bar is the one `EmailCapturePlugin` met: refused at File Cabinet upload and at SDF script object creation. Four values had been refused at upload but never tried in SDF, and four more values in NetSuite's tag value list had never been tried at all.

**Authorization.** The maintainer authorized this sandbox hand check on 2026-12-20 (ADR 0015): browser testing in the sandbox, the sandbox's NetSuite connector and disposable SDF projects, with everything created deleted and no account setting or feature changed.

**NetSuite version:** 2026.2, the same sandbox, the same preferences as the first round. SuiteCloud CLI 4.1.1.

### Test

Files as in the first round (tag block first, no mention of a tag in the description, `@NApiVersion 2.1`, canonical spelling only), with the entry point `x: () => {}`, except the bank statement parser (`parseData`, `getStandardTransactionCodes`, `getExpenseCodes`).

- **SDF.** A disposable project with one script object per file, using the plug-in object types the SuiteCloud CLI lists (`consolidatedrateadjustorplugin`, `promotionsplugin`, `shippingpartnersplugin`, `bankstatementparserplugin`, `advancedrevrecplugin`, `platformextensionplugin`); `project:validate`, then `project:deploy` one object per run. The created script records were looked for with SuiteQL.
- **Upload.** The File Cabinet's New File form in the browser, as in the first round, for `AdvancedRevRecPlugin`, `BankConnectivityPlugin`, `PlatformExtensionPlugin` and `WebApplication`, with a `Bogus` control first.

### Results

| Value                          | SDF object type                                             | Upload (2.1)          | SDF (2.1)                                            |
| ------------------------------ | ----------------------------------------------------------- | --------------------- | ---------------------------------------------------- |
| ConsolidatedRateAdjustorPlugin | consolidatedrateadjustorplugin                              | refused (first round) | not run: feature `CREATECONSOLIDATEDRATEPLUGINS` off |
| PromotionsPlugin               | promotionsplugin                                            | refused (first round) | not run: feature `CREATEPROMOTIONSPLUGINS` off       |
| ShippingPartnersPlugin         | shippingpartnersplugin                                      | refused (first round) | not run: feature `SHIPPINGPARTNERS` off              |
| BankStatementParserPlugin      | bankstatementparserplugin                                   | refused (first round) | refused at object creation                           |
| AdvancedRevRecPlugin           | advancedrevrecplugin                                        | refused               | not run: feature `ADVANCEDREVENUERECOGNITION` off    |
| PlatformExtensionPlugin        | platformextensionplugin                                     | refused               | refused at object creation                           |
| BankConnectivityPlugin         | none                                                        | refused               | no SDF script object for it                          |
| WebApplication                 | none (`sspapplication` is an SSP application, not a script) | refused               | no SDF script object for it                          |

**SDF validation.** Each plug-in object needs its feature declared as required in `manifest.xml` (for example `When the SuiteCloud project contains a promotionsplugin, the manifest must define the CREATEPROMOTIONSPLUGINS feature as required`). Declared, validation then failed on the account for four of them, for example:

```text
ERROR: To install this SuiteCloud project, the CREATEPROMOTIONSPLUGINS(Create Promotions Plug-ins) feature must be enabled in the account.
```

The same for `CREATECONSOLIDATEDRATEPLUGINS` (Create Consolidated Rate Plug-ins), `SHIPPINGPARTNERS` (Shipping Partners) and `ADVANCEDREVENUERECOGNITION` (Advanced Revenue Management (Essentials)). Turning a feature on was not authorised, so those four were not deployed. The bank statement parser and platform extension objects need no feature and passed validation.

**SDF deploy.** Both uploaded their file and then failed at custom object creation; the bank statement parser message (the platform extension one differs only in the quoted value):

```text
Failed to validate script file: Unsupported script type "BankStatementParserPlugin" provided for @NScriptType.  Supported script types for SuiteScript Version 2.1 are [[SCHEDULED, CLIENT, MAPREDUCE, SCRIPTLET, RESTLET, USEREVENT, SDFINSTALLATION, TESTPLUGIN, BUNDLEINSTALLATION, PORTLET, MASSUPDATE, PLUGINTYPEIMPL, ACTION, DATASETBUILDER, WORKBOOKBUILDER, RECORDACTION, EXAMPLE, SPASERVERSCRIPT, FIPARSER, FICONNECTIVITY, OCRPLUGIN, CUSTOMGLLINES, TAXCALCULATION, CUSTOMTOOL, PAYMENTGATEWAY, EVENTSUBSCRIBER]].
```

The CLI printed no second list. SuiteQL found no script record created.

**Upload.** The `Bogus` control was refused with both lists: `Failed to validate script file: Unsupported script type "Bogus" provided for @NScriptType. Supported script types for SuiteScript Version 2.1 are [[...]].%n%nInvalid JSDoc tag value; valid values are: @NScriptType [promotionsplugin, ..., webapplication, ..., bankconnectivityplugin, ..., advancedrevrecplugin, ..., platformextensionplugin, ...]`. Each of the four values was refused with the first list only: `Failed to validate script file: Unsupported script type "<the value as written>" provided for @NScriptType. Supported script types for SuiteScript Version 2.1 are [[...]].` (the same list as above, nothing after it).

### Explanation

`BankStatementParserPlugin` and `PlatformExtensionPlugin` now meet the `EmailCapturePlugin` bar: refused for 2.1 at upload and at SDF creation, every time. `AdvancedRevRecPlugin`, `BankConnectivityPlugin` and `WebApplication` are refused at upload too, which with the first round makes nine values in NetSuite's tag value list that upload refuses for 2.1; none of their types is in the first list. For four of them SDF creation needs an account feature that is off here, so whether SDF creates them in an account with the feature on is not shown. Two have no SDF script object, so an SDF project cannot create a script record for them at all; whether that makes them unrunnable (a file only a non-script object uses) is a question for the maintainer.

The second list appears only when the value is outside it: it names the values the tag validator knows, and a known value refused for 2.1 gets only the first list.

### Cleanup

The two SDF-uploaded files (deploy uploads files before creating objects), and the `probe257c` folder SDF created, were deleted (files from their edit form, the folder with `N/record`). No upload was saved and no script record or deployment was created. SuiteQL afterwards found no file named `bps13*`, no folder `probe257c`, and no script or deployment with a `bps13` script id.

### Decision

- `BankStatementParserPlugin` and `PlatformExtensionPlugin` join `EmailCapturePlugin` in `netSuiteRefusesScriptType`, so `noUnsupportedScriptType` (`minimal`) reports them in a 2.1 file (#257, by the rule the maintainer delegated on 2026-12-20).
- `ConsolidatedRateAdjustorPlugin`, `PromotionsPlugin`, `ShippingPartnersPlugin` and `AdvancedRevRecPlugin` (SDF needs a feature that is off) and `BankConnectivityPlugin` and `WebApplication` (no SDF script object) are left to the maintainer; until then they stay with `requireScriptType`.
- `requireScriptType` accepts `BankConnectivityPlugin`, which upload refuses for 2.1: a follow-up.

### Decision, 2026-12-20 (maintainer, #265)

This replaces the third bullet of the first round's decision (maintainer decision 3 of #192) and the last two bullets of the second round's.

- A script type confirmed to exist is allowed, by every rule ([ADR 0016](../../adr/0016-minimal-reports-only-verified-unrunnable-files.md), amendment 2026-12-20). An upload refusal in this sandbox is not evidence against a type whose SDF object needs a feature that is off here, or that has no SDF script object: no account has every feature on.
- `requireScriptType` accepts `ConsolidatedRateAdjustorPlugin`, `PromotionsPlugin` and `ShippingPartnersPlugin` (Oracle's "SuiteScript 2.1 JSDoc Tags" page), `AdvancedRevRecPlugin` and `WebApplication` (NetSuite's tag value list), and `FiConnectivityPlugin` and `FiParserPlugin` (Oracle's plug-in pages and NetSuite's tag value list; above, Create Script Record recognised them as FICONNECTIVITY and FIPARSER, but no record was saved; SDF later created a 2.1 FI Connectivity plug-in, [n-plugins-modules](n-plugins-modules.md)). It already accepted `BankConnectivityPlugin` (Oracle's Bank Connectivity plug-in page), and keeps it. It also accepts `ocrplugin` and `plugintype`, in NetSuite's spelling: they are in its tag value list, and OCRPLUGIN and PLUGINTYPEIMPL in its list of types supported for 2.1; neither was tried as a tag, and their entry points are unknown. `example` and `testplugin`, in the same lists, stay invalid by maintainer decision: internal values, not real script types.
- `EmailCapturePlugin`, `BankStatementParserPlugin` and `PlatformExtensionPlugin` stay unrunnable: NetSuite refuses them for 2.1 at upload and at SDF creation with no feature involved, and Oracle lists Email Capture as 1.0 only. `noUnsupportedScriptType` (`minimal`) keeps reporting them in a 2.1 file, though such a plug-in may still work in an older version; a legacy project updates, replaces or retires it.

### Note, 2026-12-20 (#265): what "Create Script Record" recorded

The first round's "Create Script Record" column records the script page NetSuite redirected to after the upload, which names the type it read from the tag ("the type NetSuite picks is the script page it redirects to"); only the `l` and `u` Suitelets were saved as script records. So `CUSTOMGLLINES x3`, `FICONNECTIVITY x3` and `FIPARSER x3` show that NetSuite recognised those types, not that it created a record. [n-plugins-modules](n-plugins-modules.md) took the same step later the same day and recorded the page's notice, `Invalid script type: CUSTOMGLLINES` (and `FICONNECTIVITY`, `FIPARSER`), with no record created: the two pages describe the same step and do not conflict, but the UI path creates no 2.1 plug-in record. SDF created 2.1 Custom GL Lines ([custom-gl-plugin-21](custom-gl-plugin-21.md)) and FI Connectivity plug-ins ([n-plugins-modules](n-plugins-modules.md)); no 2.1 FI Parser plug-in has been created by any path, and SDF cannot create one at 2026.2. `FiParserPlugin` stays valid because Oracle documents it and NetSuite's tag value list names it (ADR 0016, amendment 2026-12-20).

### Decision, 2026-12-20 (#265, after the fifth code review): the two types with no SDF object

The maintainer's rule: a type Oracle documents, or NetSuite's tag value list names, exists, and an account that lacks its feature must not get it reported; but a type refused with its feature on is reported. The feature state was read from the sandbox's enabled features (read only, through the NetSuite connector, the same day as the second round; no setting was changed).

- `BankConnectivityPlugin` is reported in a 2.1 file by `noUnsupportedScriptType` (`minimal`). Oracle's "Enabling Features for a Bank Connectivity Plug-in" page (section_3910314311) names one feature, Server SuiteScript, and it was on when upload refused the type; Oracle's only sample ("Creating the Bank Connectivity Plug-in Script File", section_3910289724) is tagged `@NApiVersion 2.0`, and NetSuite's list of types supported for 2.1 has no bank connectivity type. The evidence is upload only: SDF has no object for it, and Create Script Record was not tried on a file uploaded another way. It stays a valid value in a 2.0 or 2.x file, for `requireScriptType`.
- `WebApplication` stays allowed. No Oracle page cites the value; the nearest is Oracle's "N/commerce Modules" page, which ties SuiteScript 2.x to SSP applications in SuiteCommerce, and no feature for it could be identified among the sandbox's features. An upload refusal in an account where the type's feature is not known to be on does not override NetSuite's tag value list, which shows the type exists ([ADR 0016](../../adr/0016-minimal-reports-only-verified-unrunnable-files.md), amendment 2026-12-20).

### Note, 2026-12-23 (#268): the EventSubscriber entry point

This page first concluded that `handle` is not an event subscriber's entry point, and that its entry point names are unknown. The test does not show that. No new test was run: the results above stand, and only the conclusions drawn from them are corrected.

- **What was tested.** Three files that return `handle` were uploaded to the File Cabinet and saved, and Create Script Record in the browser refused each with `SuiteScript 2.1 entry point scripts must implement one script type function.` No `eventsubscriber` SDF object was tried.
- **What Oracle documents.** `handle(options)` is the entry point ("SuiteScript 2.1 Event Subscriber Script Entry Points and API", article_9100524954; "SuiteScript 2.1 Event Subscriber Script Reference", article_9100524953), and Oracle's sample returns it ("SuiteScript 2.1 Event Subscriber Script Code Samples", article_6163616630). The type definitions agree (`EntryPoints.EventSubscriber.handle` in `N/types.d.ts`). Oracle also says: "You can deploy Event Subscriber scripts only through SuiteCloud Development Framework (SDF). Event Subscribers currently aren't visible in the NetSuite user interface." (article_8125656702, article_9100524953 and article_47180719123).
- **What follows.** The refusal holds for Create Script Record, which is not a way Oracle gives to deploy this type. It does not show that `handle` is wrong, and it does not contradict Oracle's pages.
- **Unverified.** Whether NetSuite accepts a script that returns `handle` through SDF, and whether it refuses one that returns only a wrong name there ([#268](https://github.com/nemchik/biome-plugin-suitescript/issues/268)). Answered 2026-12-27 in [event-subscriber-entry-point](event-subscriber-entry-point.md): SDF deploys both, and only the one with `handle` runs.

**Decision.** No rule changes what it reports. `src/lib/script-types.ts` keeps `handle` and now cites the three pages that document it. `requireEntryPoint` keeps skipping the type, now because a refusal through SDF is untested. (Tested 2026-12-27: SDF does not refuse a wrong name, [event-subscriber-entry-point](event-subscriber-entry-point.md).)
