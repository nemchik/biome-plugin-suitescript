# Which `N/` module functions carry a `.promise` member in a SuiteScript 2.1 Map/Reduce script

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-17
- **Method:** hand check by an agent with the maintainer's authorization (ADR 0015), not a runner probe: SuiteCloud `project:deploy` of a throwaway SDF project with one Map/Reduce script (deployment status Not Scheduled), run once with Save and Execute on its deployment page, and the result read back from the execution log. Everything but the log entries was deleted afterwards (see Cleanup)
- **Script type:** Map/Reduce script
- **Contradictions settled:** none (adds the Map/Reduce script to C-043 and C-049)
- **Issue:** [#192](https://github.com/nemchik/biome-plugin-suitescript/issues/192)

[server-promise-members](server-promise-members.md) (a RESTlet), [server-promise-members-suitelet](server-promise-members-suitelet.md) (a Suitelet) and [server-promise-members-scheduled](server-promise-members-scheduled.md) (a Scheduled script) list which module-level functions of each `N/` module carry a `.promise` member. The verification runner hosts only RESTlets and Suitelets, so this runs the same check in a fourth server script type by hand.

## Test

`bps11_mr_members.js`, a 2.1 Map/Reduce script. The check runs in the `getInputData` stage, which then returns an empty list, so `map` and `summarize` do nothing. The code between `// check start` and `// check end` is a byte copy of the check in [verification/probes/server-promise-members.js](../../../verification/probes/server-promise-members.js) (compared with `diff`), elided here; the rest is the whole file. The output, JSON with keys sorted, is written in `log.audit` entries of at most 3500 characters titled `bps11 1/N`, `bps11 2/N`, ...

```js
/**
 * Hand check for #192 fifth review (biome-plugin-suitescript): the
 * server-promise-members check in a Map/Reduce script (getInputData stage), a script type the
 * verification runner cannot host. The code between the check start and
 * check end comments is a byte copy of verification/probes/
 * server-promise-members.js. It reads property names and calls nothing.
 *
 * The result is the check's JSON with keys sorted, written in log.audit
 * chunks of at most 3500 characters titled "bps11 1/N", "bps11 2/N" and so
 * on, to be read back from the execution log (scriptnote) with SuiteQL.
 *
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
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

    const writeResult = () => {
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
                title: `bps11 ${i + 1}/${count}`,
            });
        }
    };

    return {
        getInputData: () => {
            writeResult();
            return [];
        },
        map: () => {},
        summarize: () => {},
    };
});
```

SDF object:

```xml
<mapreducescript scriptid="customscript_bps11_mr">
  <name>bps11 mr promise members</name>
  <notifyowner>F</notifyowner>
  <scriptfile>[/SuiteScripts/probe192k/bps11_mr_members.js]</scriptfile>
  <scriptdeployments>
    <scriptdeployment scriptid="customdeploy_bps11_mr">
      <isdeployed>T</isdeployed>
      <loglevel>DEBUG</loglevel>
      <status>NOTSCHEDULED</status>
      <title>t</title>
    </scriptdeployment>
  </scriptdeployments>
</mapreducescript>
```

Run: the deployment's Edit page, Save and Execute; the Map/Reduce Script Status page opened. Read back: the execution log entries titled `bps11 %` (the `scriptnote` query on [server-promise-members-scheduled](server-promise-members-scheduled.md), with `bps11`).

The run wrote four entries, `bps11 1/4` to `bps11 4/4` (3500, 3500, 3500 and 976 characters); their details, joined in the order of the number before the `/`, are one JSON object of 11476 characters.

## Results

SDF deploy: SUCCESS (21 of 21 steps).

The joined output parses as JSON and is byte-identical to the Scheduled run's joined output: both have the same SHA-256 (it begins `585b8c2398f9d32e`, computed over the joined text of each). The Scheduled output is in turn identical to the RESTlet's and the Suitelet's, so every key (`engine`, `failed`, `none`, `nonFunctions`, `notEnumerable`, `readErrors`, `typings`, `withPromise` and `without`) is the same in all four script types. The parts that matter are on [server-promise-members-scheduled](server-promise-members-scheduled.md), and the full output on [server-promise-members](server-promise-members.md) under Results.

## Explanation

A Map/Reduce script sees the same modules as a RESTlet, a Suitelet and a Scheduled script: the same 21 modules with module-level promise members, the same 37 without any (`N/dataStore` among them), the same three modules that do not load, and the same two type definition members missing on the server, `https.createSecretKey.promise` and `https.createSecureString.promise` (C-049). Four server script types gave one list, byte for byte. The check ran in the `getInputData` stage only; the `map`, `reduce` and `summarize` stages were not read separately.

## Decision

The list in `src/lib/server-promise-members.ts` holds for Map/Reduce scripts unchanged; no rule changes. `noServerPromiseUnsupported` cites this page with the RESTlet, Suitelet and Scheduled pages. The other server script types (User Event, Workflow Action, Mass Update, plug-ins and the rest) were not run: C-043 records the maintainer's accepted extrapolation to them.

## Cleanup

Created by SDF: the Map/Reduce script `customscript_bps11_mr` with its deployment `customdeploy_bps11_mr` (status Not Scheduled), the file `bps11_mr_members.js` and its folder `/SuiteScripts/probe192k/`.

Removed (2026-12-17): the deployment was deleted with `N/record` (found with `N/search`), the script record by posting its edit form with `delete=Delete`, the file by posting its edit form with `delete_media=Delete`, and the `probe192k` folder with `N/record`. SuiteQL then counted scripts `customscript_bps11%`, files `bps11%` and folders `probe192k`: each 0. The four execution log entries (`bps11 1/4` to `4/4`) stay as log history.
