# `log` and `util` in every User Event and Map/Reduce entry point and in a Workflow Action script

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-20
- **Method:** hand check by an agent with the maintainer's authorization (ADR 0015), not a runner probe: a disposable SDF project deployed once with the existing `suitescript-verify` auth id (a custom record type, a User Event, a Map/Reduce and a Workflow Action script, a workflow, and three more objects that were never run; see Not run), triggered through the REST record service and a Map/Reduce Save and Execute, and read back from the execution log with SuiteQL. Everything but the execution log entries was deleted afterwards (see Cleanup)
- **Script type:** User Event script (`beforeLoad`, `beforeSubmit`, `afterSubmit`, create and edit), Map/Reduce script (`getInputData`, `map`, `reduce`, `summarize`), Workflow Action script (`onAction`)
- **Contradictions settled:** C-001 (the entry points and the script type the earlier pages did not run)
- **Issue:** [#68](https://github.com/nemchik/biome-plugin-suitescript/issues/68)

[globals-log-util-mapreduce](globals-log-util-mapreduce.md) ran the check only in `getInputData`, and [globals-log-util-userevent](globals-log-util-userevent.md) only in `beforeLoad` (create). This runs the same two checks in every stage of a Map/Reduce script, in all three User Event entry points on create and on edit, and in a Workflow Action script.

## Test

The library, `bps68b_shadow_lib.js`, is byte for byte the `bps68_shadow_lib.js` the [User Event page](globals-log-util-userevent.md#test) shows, apart from its file name: its `define` binds `N/log` to a parameter named `util` and `N/util` to one named `log`.

Each entry file is the `bps68_ue.js` of the User Event page (the globals check inline, the shadowing check from the library, one JSON object with keys sorted, written in one `log.audit` entry), with the library path changed to `./bps68b_shadow_lib`, its `@NScriptType` set to the script type, and its own returned entry points. The User Event file, in full:

```js
/**
 * Hand check for #68 (biome-plugin-suitescript): the globals-log-util check
 * inline (globalsCheck is a copy of run() in
 * verification/probes/globals-log-util-suitelet.js) and the globals-shadowing
 * check from bps68b_shadow_lib.js, in one script type the runner cannot host.
 * Output: one JSON object, keys sorted.
 *
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define(["N/log", "N/util", "./bps68b_shadow_lib", "N/plugin"], (
    logModule,
    utilModule,
    shadow,
    plugin,
) => {
    const globalsCheck = () => {
        const result = {};
        const t = (key, fn) => {
            try {
                result[key] = fn();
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
        t("typeof log (global)", () => typeof log);
        t("typeof util (global)", () => typeof util);
        t("log.debug works as a global", () => {
            log.debug("probe", "global log works in a hand check");
            return "ok";
        });
        t("N/log module is the global log", () => logModule === log);
        t("N/util module is the global util", () => utilModule === util);
        t("util.isArray works as a global", () => util.isArray([]));
        return result;
    };

    const sorted = (value) => {
        if (Array.isArray(value)) return value.map(sorted);
        if (value && typeof value === "object") {
            const out = {};
            for (const key of Object.keys(value).sort())
                out[key] = sorted(value[key]);
            return out;
        }
        return value;
    };

    const output = () => {
        try {
            return JSON.stringify(
                sorted({ globals: globalsCheck(), shadowing: shadow.check() }),
            );
        } catch (e) {
            return JSON.stringify({ THROWS: `${e.name}: ${e.message}` });
        }
    };

    return {
        beforeLoad: (context) => {
            logModule.audit({
                title: `bps68b userevent beforeLoad ${context.type}`,
                details: output(),
            });
        },
        beforeSubmit: (context) => {
            logModule.audit({
                title: `bps68b userevent beforeSubmit ${context.type}`,
                details: output(),
            });
        },
        afterSubmit: (context) => {
            logModule.audit({
                title: `bps68b userevent afterSubmit ${context.type}`,
                details: output(),
            });
            try {
                const impl = plugin.loadImplementation({
                    type: "customscript_bps68b_pty",
                    implementation: "customscript_bps68b_pim",
                });
                logModule.audit({
                    title: "bps68b plugin returned",
                    details: impl.check(),
                });
            } catch (e) {
                logModule.audit({
                    title: "bps68b plugin call failed",
                    details: `${e.name}: ${e.message}`,
                });
            }
        },
    };
});
```

The Map/Reduce file (`@NScriptType MapReduceScript`, `define(["N/log", "N/util", "./bps68b_shadow_lib"], (logModule, utilModule, shadow) => {`) ends:

```js
    return {
        getInputData: () => {
            logModule.audit({ title: "bps68b mapreduce getInputData", details: output() });
            return [1];
        },
        map: (context) => {
            logModule.audit({ title: "bps68b mapreduce map", details: output() });
            context.write({ key: "k", value: "1" });
        },
        reduce: () => {
            logModule.audit({ title: "bps68b mapreduce reduce", details: output() });
        },
        summarize: () => {
            logModule.audit({ title: "bps68b mapreduce summarize", details: output() });
        },
    };
});
```

The Workflow Action file (`@NScriptType WorkflowActionScript`, the same `define` line) ends:

```js
    return {
        onAction: () => {
            logModule.audit({ title: "bps68b workflowaction onAction", details: output() });
        },
    };
});
```

SDF objects: a custom record type `customrecord_bps68b` (name field only); `customscript_bps68b_ue` deployed on it (Testing, so it runs only for the owner, log level Debug); `customscript_bps68b_mr` (Not Scheduled); `customscript_bps68b_wa` deployed on the record type (Testing); and this workflow, which runs the Workflow Action script on entry to its only state when a record is created:

```xml
<workflow scriptid="customworkflow_bps68b">
  <name>bps68b wf</name>
  <recordtypes>[customrecord_bps68b]</recordtypes>
  <initoncreate>T</initoncreate>
  <initonvieworupdate>F</initonvieworupdate>
  <inittriggertype>AFTERSUBMIT</inittriggertype>
  <isinactive>F</isinactive>
  <islogenabled>T</islogenabled>
  <keephistory>ONLYWHENTESTING</keephistory>
  <releasestatus>TESTING</releasestatus>
  <runasadmin>F</runasadmin>
  <workflowstates>
    <workflowstate scriptid="workflowstate_bps68b">
      <name>s1</name>
      <donotexitworkflow>F</donotexitworkflow>
      <positionx>243</positionx>
      <positiony>133</positiony>
      <workflowactions triggertype="ONENTRY">
        <customaction scriptid="workflowaction_bps68b">
          <isinactive>F</isinactive>
          <scripttype>[customscript_bps68b_wa]</scripttype>
          <initcondition>
            <formula></formula>
            <type>VISUAL_BUILDER</type>
          </initcondition>
        </customaction>
      </workflowactions>
    </workflowstate>
  </workflowstates>
</workflow>
```

Run:

1. One record of the custom record type created, then its name updated, through the REST record service (the NetSuite AI connector's `ns_createRecord` and `ns_updateRecord`), as the script owner. The create fired the User Event's three entry points with `create` and the workflow; the update fired them with `edit`.
2. The Map/Reduce deployment's Save and Execute. `getInputData` returns one value, so `map` writes one key and `reduce` and `summarize` run once each.

Read back:

```sql
SELECT title, type, LENGTH(detail) AS len, detail
FROM scriptnote
WHERE title LIKE 'bps68b%'
```

## Results

Eleven `AUDIT` entries, one per run of an entry point:

- `bps68b userevent beforeLoad create`, `bps68b userevent beforeSubmit create`, `bps68b userevent afterSubmit create`
- `bps68b userevent beforeLoad edit`, `bps68b userevent beforeSubmit edit`, `bps68b userevent afterSubmit edit`
- `bps68b mapreduce getInputData`, `bps68b mapreduce map`, `bps68b mapreduce reduce`, `bps68b mapreduce summarize`
- `bps68b workflowaction onAction`

All eleven have the same `detail` (SuiteQL: 11 entries, 1 distinct `detail`, 717 characters), the text the earlier Map/Reduce, Scheduled, User Event and client pages recorded:

```json
{
    "globals": {
        "N/log module is the global log": true,
        "N/util module is the global util": true,
        "engine": {
            "graal": "undefined",
            "guess": "2.1",
            "promise": "function",
            "toSource": "undefined"
        },
        "log.debug works as a global": "ok",
        "typeof log (global)": "object",
        "typeof util (global)": "object",
        "util.isArray works as a global": true
    },
    "shadowing": {
        "engine": {
            "graal": "undefined",
            "guess": "2.1",
            "promise": "function",
            "toSource": "undefined"
        },
        "log (bound to N/util): typeof debug": "undefined",
        "log (bound to N/util): typeof isArray": "function",
        "log.isArray([]) on the shadowing binding": true,
        "util (bound to N/log): typeof debug": "function",
        "util (bound to N/log): typeof isArray": "undefined",
        "util.debug call on the shadowing binding": "ok"
    }
}
```

The REST record service's create fired `beforeLoad` too, with `context.type` `create`, and its update fired it with `edit`.

## Not run

The same deploy held three more objects, and none produced a result:

- A custom plug-in type `customscript_bps68b_pty` (method `check`) and an implementation `customscript_bps68b_pim`, called from the User Event's `afterSubmit` with `N/plugin` `loadImplementation`. Both calls failed before any plug-in code ran: `UNABLE_TO_FIND_IMPLEMENTATION_1_FOR_PLUGIN_2: Unable to find implementation null for plugin customscript_bps68b_pty` without an implementation id, and `... Unable to find implementation customscript_bps68b_pim for plugin customscript_bps68b_pty` with one (probably because the implementation was not enabled on Manage Plug-ins; not checked).
- A Mass Update script `customscript_bps68b_mu` and a Portlet script `customscript_bps68b_pt`, deployed but never triggered: the maintainer stopped further testing for #68 before they ran.

## Explanation

The globals and the shadowing behave the same in every entry point run here as in the RESTlet, the Suitelet and the earlier pages: `log` and `util` exist, are the `N/log` and `N/util` modules, and a `define` parameter that rebinds either name hides the global in its scope with nothing failing. Neither the Map/Reduce stage nor the User Event entry point or event type changes it, and a Workflow Action script, run from a workflow, behaves the same. The engine report shows 2.1 throughout.

## Decision

C-001 cites this page for the other Map/Reduce stages, the other User Event entry points and event types, and Workflow Action scripts. With it, the maintainer decided on 2026-12-20 that the coverage is enough to treat C-001 as verified for every script type and entry point (see C-001's decision); `noGlobalShadowing`, `noLogModule`, `requireLogModule`, `noMissingModules` and `noUtilModule` cite it. No rule changes.

## Cleanup

Created by the deploy: the files `bps68b_shadow_lib.js`, `bps68b_ue.js`, `bps68b_mr.js`, `bps68b_mu.js`, `bps68b_wa.js`, `bps68b_pt.js`, `bps68b_pty.js` and `bps68b_pim.js` in `SuiteScripts`; the custom record type; seven script records (User Event, Map/Reduce, Mass Update, Workflow Action, Portlet, plug-in type, plug-in implementation) and their seven deployments; the workflow. A second deploy added the plug-in implementation and changed the User Event's `loadImplementation` call; nothing else changed. Created by the run: one record of the custom record type.

Removed (2026-12-20), in this order: the record and the five deployments that are not plug-in ones with `N/record` from a script page's console (the record's name checked first); the workflow from its edit page (Actions > Delete); the seven script records by posting each edit form with `delete=Delete` (the plug-in implementation and type from their own pages, `plugin.nl` and `plugintype.nl`; their deployments went with them); the custom record type by posting its edit form with `delete=Delete`; each file by posting its edit form with `delete_media=Delete` (each name checked first). SuiteQL then counted scripts `customscript_bps68b%`, deployments `customdeploy_bps68b%`, files `bps68b%`, workflows `customworkflow_bps68b%` and custom record types `customrecord_bps68b%`: each 0. The execution log entries (`bps68b ...` and the `probe` debug entries) stay as log history. No account setting, preference, feature, role or credential was changed, and the Manage Plug-ins page was not touched.
