# Which `N/` module functions carry a `.promise` member in a SuiteScript 2.1 Scheduled script

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-17
- **Method:** hand check by an agent with the maintainer's authorization (ADR 0015), not a runner probe: SuiteCloud `project:deploy` of a throwaway SDF project with one Scheduled script (deployment status Not Scheduled), run once with Save and Execute on its deployment page, and the result read back from the execution log with SuiteQL. Everything but the log entries was deleted afterwards (see Cleanup)
- **Script type:** Scheduled script
- **Contradictions settled:** C-043, C-049 (the RESTlet run settled both; this adds the Scheduled script)
- **Issue:** [#192](https://github.com/nemchik/biome-plugin-suitescript/issues/192)

[server-promise-members](server-promise-members.md) (a RESTlet) and [server-promise-members-suitelet](server-promise-members-suitelet.md) (a Suitelet) list which module-level functions of each `N/` module carry a `.promise` member. The verification runner hosts only RESTlets and Suitelets, so this runs the same check in a third server script type by hand. [server-promise-members-mapreduce](server-promise-members-mapreduce.md) ran it in a fourth, a Map/Reduce script.

## Test

`bps10_sched_members.js`, a 2.1 Scheduled script. The code between `// check start` and `// check end` is a byte copy of the check in [verification/probes/server-promise-members.js](../../../verification/probes/server-promise-members.js) (compared with `diff`), elided here; the rest is the whole file. The output, JSON with keys sorted, is written in `log.audit` entries of at most 3500 characters titled `bps10 1/N`, `bps10 2/N`, ...

```js
/**
 * Hand check for #192 batch 7 (biome-plugin-suitescript): the
 * server-promise-members check in a Scheduled script, a script type the
 * verification runner cannot host. The code between the check start and
 * check end comments is a byte copy of verification/probes/
 * server-promise-members.js. It reads property names and calls nothing.
 *
 * The result is the check's JSON with keys sorted, written in log.audit
 * chunks of at most 3500 characters titled "bps10 1/N", "bps10 2/N" and so
 * on, to be read back from the execution log (scriptnote) with SuiteQL.
 *
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 */
define(["N/log"], (log) => {
    // check start
    // ... the check, byte-identical to verification/probes/server-promise-members.js ...
    // check end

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

    return {
        execute: () => {
            let text;
            try {
                text = JSON.stringify(sorted(check()));
            } catch (e) {
                text = JSON.stringify({ THROWS: `${e.name}: ${e.message}` });
            }
            const size = 3500;
            const count = Math.max(1, Math.ceil(text.length / size));
            for (let i = 0; i < count; i++) {
                log.audit({
                    details: text.slice(i * size, (i + 1) * size),
                    title: `bps10 ${i + 1}/${count}`,
                });
            }
        },
    };
});
```

SDF object:

```xml
<scheduledscript scriptid="customscript_bps10_sched">
  <name>bps10 sched promise members</name>
  <notifyowner>F</notifyowner>
  <scriptfile>[/SuiteScripts/probe192j/bps10_sched_members.js]</scriptfile>
  <scriptdeployments>
    <scriptdeployment scriptid="customdeploy_bps10_sched">
      <isdeployed>T</isdeployed>
      <loglevel>DEBUG</loglevel>
      <status>NOTSCHEDULED</status>
      <title>t</title>
    </scriptdeployment>
  </scriptdeployments>
</scheduledscript>
```

Run: the deployment's Edit page, Save and Execute; the status page showed the script as API version 2.1. Read back:

```sql
SELECT date, type, title, detail
FROM scriptnote
WHERE title LIKE 'bps10 %'
ORDER BY date DESC
```

The run wrote four entries, `bps10 1/4` to `bps10 4/4`; their `detail`, joined in the order of the number before the `/`, is one JSON object of 11476 characters.

## Results

SDF deploy: SUCCESS (21 of 21 steps).

The joined output is byte-identical to the RESTlet run's `result` and to the Suitelet run's, each serialized with keys sorted (compared by script): every key, `engine`, `failed`, `none`, `nonFunctions`, `notEnumerable`, `readErrors`, `typings`, `withPromise` and `without`, is the same. The parts that matter, from the Scheduled run (`typings` cut to `N/https`; every other declared member is `function`):

```json
{
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "failed": {
        "N/commerce/webSite": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: N/commerce/webSite.js",
        "N/portlet": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: N/portlet.js",
        "N/task/accountMigration": "THROWS: MODULE_DOES_NOT_EXIST: Module does not exist: N/task/accountMigration.js"
    },
    "none": [
        "N/auth",
        "N/cache",
        "N/certificateControl",
        "N/commerce/recordView",
        "N/commerce/webstore/order",
        "N/commerce/webstore/shopper",
        "N/compress",
        "N/config",
        "N/crypto",
        "N/crypto/certificate",
        "N/crypto/random",
        "N/dataStore",
        "N/datasetLink",
        "N/encode",
        "N/error",
        "N/file",
        "N/https/clientCertificate",
        "N/keyControl",
        "N/log",
        "N/manufacturing/productionCharges",
        "N/pgp",
        "N/piremoval",
        "N/plugin",
        "N/redirect",
        "N/render",
        "N/runtime",
        "N/sftp",
        "N/sso",
        "N/task",
        "N/task/accounting/recognition",
        "N/ui/dialog",
        "N/ui/message",
        "N/ui/serverWidget",
        "N/url",
        "N/util",
        "N/workflow",
        "N/xml"
    ],
    "notEnumerable": {
        "N/commerce/webstore/shopper": ["constructor"],
        "N/dataStore": ["__esModule"],
        "N/runtime": ["constructor"]
    },
    "readErrors": {},
    "typings": {
        "N/https": {
            "createSecretKey": "undefined",
            "createSecureString": "undefined",
            "delete": "function",
            "get": "function",
            "post": "function",
            "put": "function",
            "request": "function",
            "requestRestlet": "function",
            "requestSuitelet": "function"
        }
    },
    "withPromise": {
        "N/action": ["execute", "find", "get"],
        "N/commerce/promising": ["getAvailableDate"],
        "N/currency": ["exchangeRate"],
        "N/currentRecord": ["get"],
        "N/dataset": ["describe", "list", "listPaged", "load"],
        "N/documentCapture": [
            "documentToStructure",
            "documentToText",
            "getRemainingConcurrency",
            "getRemainingFreeUsage",
            "parseResult"
        ],
        "N/email": ["send", "sendBulk", "sendCampaignEvent"],
        "N/format": ["populatePhoneFormatCache"],
        "N/format/i18n": ["populatePhoneFormatCache"],
        "N/http": ["delete", "get", "post", "put", "request"],
        "N/https": [
            "delete",
            "get",
            "post",
            "put",
            "request",
            "requestRestlet",
            "requestSuiteTalkRest",
            "requestSuitelet"
        ],
        "N/llm": [
            "chat",
            "chatStreamed",
            "embed",
            "evaluatePrompt",
            "evaluatePromptStreamed",
            "executePrompt",
            "executePromptStreamed",
            "generateText",
            "generateTextStreamed",
            "getRemainingConcurrency",
            "getRemainingEmbedConcurrency",
            "getRemainingFreeEmbedUsage",
            "getRemainingFreeUsage",
            "getRemainingUsage",
            "reRank"
        ],
        "N/machineTranslation": ["translate"],
        "N/query": [
            "delete",
            "listTables",
            "load",
            "runSuiteQL",
            "runSuiteQLPaged"
        ],
        "N/record": [
            "attach",
            "copy",
            "create",
            "delete",
            "detach",
            "load",
            "submitFields",
            "transform"
        ],
        "N/recordContext": ["getContext"],
        "N/search": [
            "create",
            "delete",
            "duplicates",
            "global",
            "load",
            "lookupFields"
        ],
        "N/suiteAppInfo": [
            "isBundleInstalled",
            "isSuiteAppInstalled",
            "listBundlesContainingScripts",
            "listInstalledBundles",
            "listInstalledSuiteApps",
            "listSuiteAppsContainingScripts"
        ],
        "N/transaction": ["void"],
        "N/translation": ["get", "load"],
        "N/workbook": [
            "createPivotStorage",
            "list",
            "listPaged",
            "load",
            "loadPivotResults"
        ]
    }
}
```

The full output is on [server-promise-members](server-promise-members.md) under Results.

## Explanation

A Scheduled script sees the same modules as a RESTlet and a Suitelet: the same 21 modules with module-level promise members, the same 37 without any (`N/dataStore` among them), the same three modules that do not load, and the same two type definition members missing on the server, `https.createSecretKey.promise` and `https.createSecureString.promise` (C-049). Three server script types, run three ways (the runner's RESTlet, the runner's Suitelet host, a deployed Scheduled script), gave one list; the Map/Reduce hand check ([server-promise-members-mapreduce](server-promise-members-mapreduce.md)) gave it a fourth time.

## Decision

The list in `src/lib/server-promise-members.ts` holds for Scheduled scripts unchanged; no rule changes. `noServerPromiseUnsupported` cites this page with the RESTlet, Suitelet and Map/Reduce pages: its list is verified for module-level functions in those four script types; the other server script types are the maintainer's accepted extrapolation (unverified, C-043), and object methods are unverified.

## Cleanup

Created by SDF: the Scheduled script `customscript_bps10_sched` with its deployment `customdeploy_bps10_sched` (status Not Scheduled), the file `bps10_sched_members.js` and its folder `/SuiteScripts/probe192j/`.

Removed (2026-12-17): the deployment was deleted with `N/record` (found with `N/search`), the script record by posting its edit form with `delete=Delete`, the file by posting its edit form with `delete_media=Delete`, and the `probe192j` folder with `N/record`. SuiteQL then counted scripts `customscript_bps10%`, files `bps10%` and folders `probe192j`: each 0. The four execution log entries (`bps10 1/4` to `4/4`) stay as log history.
