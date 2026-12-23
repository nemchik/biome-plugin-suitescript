# `url.resolveRecord` builds the pages of scripts and deployments, not of files, roles or saved searches

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-23
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/url-resolve-internal-pages.js](../../../verification/probes/url-resolve-internal-pages.js)
- **Contradictions settled:** none
- **Issue:** [#317](https://github.com/nemchik/biome-plugin-suitescript/issues/317) (spec [#305](https://github.com/nemchik/biome-plugin-suitescript/issues/305))

## Test

```js
/**
 * Which hard-coded NetSuite page URLs can `N/url` and `N/file` replace?
 * `noHardcodedAccountUrls` tells the reader to build an `/app/...nl?id=` record
 * URL with `url.resolveRecord()`, a `scriptlet.nl` URL with
 * `url.resolveScript()`, and to read a `media.nl` URL from `file.url`. Whether
 * `resolveRecord` takes a script record (`scriptrecord.nl?id=`) or another setup
 * record is not documented, so each type is tried, on the runner's own Suitelet
 * and its deployment. A made-up type and a customer are the controls.
 *
 * A URL is reported as its path, its parameter names and whether `id` is the id
 * that was asked for; never the host, the account or an id. A refused type is
 * reported as `THROWS`. The record types whose page is only looked up (a role, a
 * workflow) get the Suitelet's id, since only the page matters.
 *
 * `@writes` because it saves one text file in the scratch folder with `N/file`,
 * which the host deletes. It declares SuiteScript (`ADMI_CUSTOMSCRIPT`) to read
 * the runner's own script ids.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @permission ADMI_CUSTOMSCRIPT VIEW
 * @rule noHardcodedAccountUrls
 */
define(["N/file", "N/query", "N/url"], (file, query, url) => ({
    run(_params, { scratch }) {
        const result = {};
        const clean = (text) =>
            String(text)
                .replace(/https?:\/\/[^\s/]+/g, "<host>")
                .split(scratch.prefix)
                .join("<prefix>")
                .replace(/\d{2,}/g, "<N>");
        const t = (key, fn) => {
            try {
                result[key] = fn();
            } catch (e) {
                result[key] = `THROWS: ${e?.name}: ${clean(e?.message)}`;
            }
        };
        /** A URL without its host, account and values. */
        const shape = (value, id) => {
            if (typeof value !== "string" || value === "") {
                return value === ""
                    ? "an empty string"
                    : `not text: ${typeof value}`;
            }
            const [path = "", search = ""] = value
                .replace(/^https?:\/\/[^/]+/, "")
                .split("?");
            const pairs = search
                .split("&")
                .filter(Boolean)
                .map((pair) => pair.split("="));
            const out = {
                host: /^https?:\/\//.test(value) ? "included" : "not included",
                parameters: pairs.map(([name]) => name).sort(),
                path: clean(path),
            };
            if (id !== undefined) {
                const given = pairs.find(([name]) => name === "id");
                out.id = !given
                    ? "no id parameter"
                    : given[1] === String(id)
                      ? "the id asked for"
                      : "another value";
            }
            return out;
        };

        // The runner's ids: customrecord_<runner id>_sc is its scratch record type.
        const runner = scratch.recordType
            .replace(/^customrecord_/, "")
            .replace(/_sc$/, "");
        const scriptId = `customscript_${runner}_sl`;
        const deploymentId = `customdeploy_${runner}_s0`;
        const idOf = (table, scriptid) =>
            query
                .runSuiteQL({
                    params: [scriptid],
                    query: `SELECT id FROM ${table} WHERE LOWER(scriptid) = ?`,
                })
                .asMappedResults()[0]?.id;
        const ids = {};
        for (const [name, table, scriptid] of [
            ["script", "script", scriptId],
            ["deployment", "scriptdeployment", deploymentId],
        ]) {
            t(`own ${name} found`, () => {
                ids[name] = idOf(table, scriptid);
                return ids[name] !== undefined && ids[name] !== null;
            });
        }
        const script = ids.script ?? 1;
        const resolve = (recordType, recordId) => () =>
            shape(url.resolveRecord({ recordId, recordType }), recordId);

        for (const type of [
            "script",
            "scriptrecord",
            "suitelet",
            "restlet",
            "clientscript",
            "usereventscript",
            "scheduledscript",
            "mapreducescript",
            "massupdatescript",
            "workflowactionscript",
            "portlet",
            "bundleinstallationscript",
            "role",
            "workflow",
            "savedsearch",
            "customrecordtype",
            "folder",
            "file",
        ]) {
            t(`resolveRecord: ${type}`, resolve(type, script));
        }
        t(
            "resolveRecord: scriptdeployment",
            resolve("scriptdeployment", ids.deployment ?? 1),
        );
        t("resolveRecord: customer (control)", resolve("customer", 1));
        t(
            "resolveRecord: made-up type (control)",
            resolve("ssv_no_such_type", 1),
        );
        t("resolveScript: Suitelet, internal URL", () =>
            shape(url.resolveScript({ deploymentId, scriptId })),
        );
        t("file.url of a saved file", () => {
            const id = file
                .create({
                    contents: "probe",
                    fileType: file.Type.PLAINTEXT,
                    folder: scratch.folderId,
                    name: `${scratch.prefix}url.txt`,
                })
                .save();
            return shape(file.load({ id }).url, id);
        });
        return result;
    },
}));
```

## Results

```json
{
    "file.url of a saved file": {
        "host": "not included",
        "id": "the id asked for",
        "parameters": ["_xt", "c", "h", "id", "mv"],
        "path": "/core/media/media.nl"
    },
    "own deployment found": true,
    "own script found": true,
    "resolveRecord: bundleinstallationscript": {
        "host": "not included",
        "id": "the id asked for",
        "parameters": ["compid", "id"],
        "path": "/app/common/scripting/script.nl"
    },
    "resolveRecord: clientscript": {
        "host": "not included",
        "id": "the id asked for",
        "parameters": ["compid", "id"],
        "path": "/app/common/scripting/script.nl"
    },
    "resolveRecord: customer (control)": {
        "host": "not included",
        "id": "the id asked for",
        "parameters": ["compid", "id"],
        "path": "/app/common/entity/custjob.nl"
    },
    "resolveRecord: customrecordtype": {
        "host": "not included",
        "id": "the id asked for",
        "parameters": ["compid", "id"],
        "path": "/app/common/custom/custrecord.nl"
    },
    "resolveRecord: file": "THROWS: INVALID_RCRD_TYPE: nlapiResolveURL: type argument file is not a valid record or is not available in your account. Please see the documentation for a list of supported record types.",
    "resolveRecord: folder": {
        "host": "not included",
        "id": "the id asked for",
        "parameters": ["compid", "id"],
        "path": "/app/common/media/mediaitemfolder.nl"
    },
    "resolveRecord: made-up type (control)": "THROWS: INVALID_RCRD_TYPE: The record type [SSV_NO_SUCH_TYPE] is invalid.",
    "resolveRecord: mapreducescript": {
        "host": "not included",
        "id": "the id asked for",
        "parameters": ["compid", "id"],
        "path": "/app/common/scripting/script.nl"
    },
    "resolveRecord: massupdatescript": {
        "host": "not included",
        "id": "the id asked for",
        "parameters": ["compid", "id"],
        "path": "/app/common/scripting/script.nl"
    },
    "resolveRecord: portlet": {
        "host": "not included",
        "id": "the id asked for",
        "parameters": ["compid", "id"],
        "path": "/app/common/scripting/script.nl"
    },
    "resolveRecord: restlet": {
        "host": "not included",
        "id": "the id asked for",
        "parameters": ["compid", "id"],
        "path": "/app/common/scripting/script.nl"
    },
    "resolveRecord: role": "THROWS: INVALID_RCRD_TYPE: nlapiResolveURL: type argument role is not a valid record or is not available in your account. Please see the documentation for a list of supported record types.",
    "resolveRecord: savedsearch": "THROWS: INVALID_RCRD_TYPE: nlapiResolveURL: type argument savedsearch is not a valid record or is not available in your account. Please see the documentation for a list of supported record types.",
    "resolveRecord: scheduledscript": {
        "host": "not included",
        "id": "the id asked for",
        "parameters": ["compid", "id"],
        "path": "/app/common/scripting/script.nl"
    },
    "resolveRecord: script": {
        "host": "not included",
        "id": "the id asked for",
        "parameters": ["compid", "id"],
        "path": "/app/common/scripting/script.nl"
    },
    "resolveRecord: scriptdeployment": {
        "host": "not included",
        "id": "the id asked for",
        "parameters": ["compid", "id"],
        "path": "/app/common/scripting/scriptrecord.nl"
    },
    "resolveRecord: scriptrecord": "THROWS: INVALID_RCRD_TYPE: The record type [SCRIPTRECORD] is invalid.",
    "resolveRecord: suitelet": {
        "host": "not included",
        "id": "the id asked for",
        "parameters": ["compid", "id"],
        "path": "/app/common/scripting/script.nl"
    },
    "resolveRecord: usereventscript": {
        "host": "not included",
        "id": "the id asked for",
        "parameters": ["compid", "id"],
        "path": "/app/common/scripting/script.nl"
    },
    "resolveRecord: workflow": {
        "host": "not included",
        "id": "the id asked for",
        "parameters": ["compid", "id"],
        "path": "/app/common/workflow/setup/workflow.nl"
    },
    "resolveRecord: workflowactionscript": {
        "host": "not included",
        "id": "the id asked for",
        "parameters": ["compid", "id"],
        "path": "/app/common/scripting/script.nl"
    },
    "resolveScript: Suitelet, internal URL": {
        "host": "not included",
        "parameters": ["compid", "deploy", "script"],
        "path": "/app/site/hosting/scriptlet.nl"
    }
}
```

Permissions (the level the probe's execution role held of each key it declared, read in the host):

```json
{
    "ADMI_CUSTOMSCRIPT": "VIEW"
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
        "after": 4910,
        "before": 4960
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

## Explanation

| Page                                     | `recordType`                                                                                                                                                                                                          |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/app/common/scripting/script.nl`        | `script`, or the script's own type: `suitelet`, `restlet`, `clientscript`, `usereventscript`, `scheduledscript`, `mapreducescript`, `massupdatescript`, `workflowactionscript`, `portlet`, `bundleinstallationscript` |
| `/app/common/scripting/scriptrecord.nl`  | `scriptdeployment`                                                                                                                                                                                                    |
| `/app/common/workflow/setup/workflow.nl` | `workflow`                                                                                                                                                                                                            |
| `/app/common/custom/custrecord.nl`       | `customrecordtype`                                                                                                                                                                                                    |
| `/app/common/media/mediaitemfolder.nl`   | `folder`                                                                                                                                                                                                              |

- **Refused** with `INVALID_RCRD_TYPE`: `file`, `role`, `savedsearch`, and `scriptrecord`, which is the name of the deployment's page and not a record type.
- **Each URL is relative** (no host) and carries `id` and `compid`.
- **The id is not checked against the type.** The probe passed the Suitelet's id for every type in the first table except the deployment, and still got a URL, so a URL is no proof that the record exists.
- **`url.resolveScript`** gives `/app/site/hosting/scriptlet.nl` for a Suitelet.
- **`file.url`** gives a `/core/media/media.nl` URL with `h` and `c` among its parameters, for a file the probe did not make available without login.

## Decision

[`noHardcodedAccountUrls`](../../rules/noHardcodedAccountUrls.md) keeps its patterns and messages. Its page now says which `recordType` gives a script's and a deployment's page, and that `resolveRecord` cannot build the page of a role, a saved search or a file (#317).
