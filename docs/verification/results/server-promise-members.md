# Which `N/` module functions carry a `.promise` member in a SuiteScript 2.1 server script

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-17
- **Method:** deployed RESTlet (the suitescript-verify runner), a writing probe (`@writes`)
- **Script type:** RESTlet
- **Probe:** [verification/probes/server-promise-members.js](../../../verification/probes/server-promise-members.js)
- **Contradictions settled:** C-043
- **Issue:** [#192](https://github.com/nemchik/biome-plugin-suitescript/issues/192)

Oracle's "Promises in SuiteScript 2.1 Server Scripts" says server-side promises work only in `N/dataStore`, `N/http`, `N/https`, `N/llm`, `N/query`, `N/search` and `N/transaction`, and that other modules' promise APIs "result in an error" (C-043). [server-promises-record](server-promises-record.md) and [server-promises-modules](server-promises-modules.md) showed the list is incomplete (`N/record` and `N/email` work) and that `N/file` and `N/render` have no `.promise` member, so calling one throws a `TypeError`. This probe asks the server for the whole picture: it loads every `N/` module the type definitions and the suitescript-verify package know (with its own `require`, so a missing module is reported) and lists, for each, the functions that carry a `.promise` function. It calls nothing. It reads only a module's own functions (`record.load`), not methods of the objects they return (`Record.save`).

## Test

```js
/**
 * Which `N/` modules' functions carry a `.promise` member in a 2.1 server
 * script? `noServerPromiseUnsupported` reports `<module>.<function>.promise()`
 * for every module outside its supported list, and the type definitions declare
 * `.promise` members on only a few of them (C-043). This loads every module the
 * type definitions and the suitescript-verify package know (apart from
 * `N/types` and the plug-in and script type interfaces, which are not run-time
 * modules) and lists, for each, the functions that carry a `.promise` function,
 * so a promise member the type definitions miss is found. It calls nothing.
 *
 * Each module is loaded with its own `require` inside `run()`, never as a
 * `define` dependency, so a module the account lacks or a client-only module
 * is reported rather than stopping the host from loading.
 *
 * A writing probe only because several of these modules are classified as
 * writing (package guide, Modules); it reads property names only.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @rule noServerPromiseUnsupported
 * @contradiction C-043
 */
define([], () => ({
    run() {
        const result = { failed: {}, none: [], withPromise: {} };
        try {
            result.engine = {
                graal: typeof Graal,
                guess:
                    typeof Object.prototype.toSource === "function"
                        ? "2.0"
                        : typeof Promise === "function"
                          ? "2.1"
                          : "unknown",
                promise: typeof Promise,
                toSource: typeof Object.prototype.toSource,
            };
        } catch (e) {
            result.engine = `THROWS: ${e.name}: ${e.message}`;
        }
        const scan = (name, requireIt) => {
            let module;
            let outcome = "neither callback ran before require returned";
            try {
                requireIt(
                    (m) => {
                        module = m;
                        outcome = "success";
                    },
                    (e) => {
                        outcome = `error: ${e?.name}: ${e?.message}`;
                    },
                );
            } catch (e) {
                outcome = `THROWS: ${e.name}: ${e.message}`;
            }
            if (outcome !== "success") {
                result.failed[name] = outcome;
                return;
            }
            try {
                const keys = Object.keys(module ?? {})
                    .filter((key) => typeof module[key]?.promise === "function")
                    .sort();
                if (keys.length) result.withPromise[name] = keys;
                else result.none.push(name);
            } catch (e) {
                result.failed[name] =
                    `THROWS while listing: ${e.name}: ${e.message}`;
            }
        };

        scan("N/action", (ok, fail) => require(["N/action"], ok, fail));
        scan("N/auth", (ok, fail) => require(["N/auth"], ok, fail));
        scan("N/cache", (ok, fail) => require(["N/cache"], ok, fail));
        scan("N/certificateControl", (ok, fail) =>
            require(["N/certificateControl"], ok, fail),
        );
        scan("N/commerce/promising", (ok, fail) =>
            require(["N/commerce/promising"], ok, fail),
        );
        scan("N/commerce/recordView", (ok, fail) =>
            require(["N/commerce/recordView"], ok, fail),
        );
        scan("N/commerce/webSite", (ok, fail) =>
            require(["N/commerce/webSite"], ok, fail),
        );
        scan("N/commerce/webstore/order", (ok, fail) =>
            require(["N/commerce/webstore/order"], ok, fail),
        );
        scan("N/commerce/webstore/shopper", (ok, fail) =>
            require(["N/commerce/webstore/shopper"], ok, fail),
        );
        scan("N/compress", (ok, fail) => require(["N/compress"], ok, fail));
        scan("N/config", (ok, fail) => require(["N/config"], ok, fail));
        scan("N/crypto", (ok, fail) => require(["N/crypto"], ok, fail));
        scan("N/crypto/certificate", (ok, fail) =>
            require(["N/crypto/certificate"], ok, fail),
        );
        scan("N/crypto/random", (ok, fail) =>
            require(["N/crypto/random"], ok, fail),
        );
        scan("N/currency", (ok, fail) => require(["N/currency"], ok, fail));
        scan("N/currentRecord", (ok, fail) =>
            require(["N/currentRecord"], ok, fail),
        );
        scan("N/dataStore", (ok, fail) => require(["N/dataStore"], ok, fail));
        scan("N/dataset", (ok, fail) => require(["N/dataset"], ok, fail));
        scan("N/datasetLink", (ok, fail) =>
            require(["N/datasetLink"], ok, fail),
        );
        scan("N/documentCapture", (ok, fail) =>
            require(["N/documentCapture"], ok, fail),
        );
        scan("N/email", (ok, fail) => require(["N/email"], ok, fail));
        scan("N/encode", (ok, fail) => require(["N/encode"], ok, fail));
        scan("N/error", (ok, fail) => require(["N/error"], ok, fail));
        scan("N/file", (ok, fail) => require(["N/file"], ok, fail));
        scan("N/format", (ok, fail) => require(["N/format"], ok, fail));
        scan("N/format/i18n", (ok, fail) =>
            require(["N/format/i18n"], ok, fail),
        );
        scan("N/http", (ok, fail) => require(["N/http"], ok, fail));
        scan("N/https", (ok, fail) => require(["N/https"], ok, fail));
        scan("N/https/clientCertificate", (ok, fail) =>
            require(["N/https/clientCertificate"], ok, fail),
        );
        scan("N/keyControl", (ok, fail) => require(["N/keyControl"], ok, fail));
        scan("N/llm", (ok, fail) => require(["N/llm"], ok, fail));
        scan("N/log", (ok, fail) => require(["N/log"], ok, fail));
        scan("N/machineTranslation", (ok, fail) =>
            require(["N/machineTranslation"], ok, fail),
        );
        scan("N/manufacturing/productionCharges", (ok, fail) =>
            require(["N/manufacturing/productionCharges"], ok, fail),
        );
        scan("N/pgp", (ok, fail) => require(["N/pgp"], ok, fail));
        scan("N/piremoval", (ok, fail) => require(["N/piremoval"], ok, fail));
        scan("N/plugin", (ok, fail) => require(["N/plugin"], ok, fail));
        scan("N/portlet", (ok, fail) => require(["N/portlet"], ok, fail));
        scan("N/query", (ok, fail) => require(["N/query"], ok, fail));
        scan("N/record", (ok, fail) => require(["N/record"], ok, fail));
        scan("N/recordContext", (ok, fail) =>
            require(["N/recordContext"], ok, fail),
        );
        scan("N/redirect", (ok, fail) => require(["N/redirect"], ok, fail));
        scan("N/render", (ok, fail) => require(["N/render"], ok, fail));
        scan("N/runtime", (ok, fail) => require(["N/runtime"], ok, fail));
        scan("N/search", (ok, fail) => require(["N/search"], ok, fail));
        scan("N/sftp", (ok, fail) => require(["N/sftp"], ok, fail));
        scan("N/sso", (ok, fail) => require(["N/sso"], ok, fail));
        scan("N/suiteAppInfo", (ok, fail) =>
            require(["N/suiteAppInfo"], ok, fail),
        );
        scan("N/task", (ok, fail) => require(["N/task"], ok, fail));
        scan("N/task/accounting/recognition", (ok, fail) =>
            require(["N/task/accounting/recognition"], ok, fail),
        );
        scan("N/task/accountMigration", (ok, fail) =>
            require(["N/task/accountMigration"], ok, fail),
        );
        scan("N/transaction", (ok, fail) =>
            require(["N/transaction"], ok, fail),
        );
        scan("N/translation", (ok, fail) =>
            require(["N/translation"], ok, fail),
        );
        scan("N/ui/dialog", (ok, fail) => require(["N/ui/dialog"], ok, fail));
        scan("N/ui/message", (ok, fail) => require(["N/ui/message"], ok, fail));
        scan("N/ui/serverWidget", (ok, fail) =>
            require(["N/ui/serverWidget"], ok, fail),
        );
        scan("N/url", (ok, fail) => require(["N/url"], ok, fail));
        scan("N/util", (ok, fail) => require(["N/util"], ok, fail));
        scan("N/workbook", (ok, fail) => require(["N/workbook"], ok, fail));
        scan("N/workflow", (ok, fail) => require(["N/workflow"], ok, fail));
        scan("N/xml", (ok, fail) => require(["N/xml"], ok, fail));
        return result;
    },
}));
```

## Results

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

Usage (governance units remaining before and after the run; information only, never part of the expected output):

```json
{
    "RESTlet": {
        "after": 4990,
        "before": 5000
    },
    "RESTlet host": {
        "after": 4960,
        "before": 4960
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

## Explanation

The server's own list differs from Oracle's in both directions:

- **21 modules have promise members, 15 of them not on Oracle's list**: `N/action`, `N/commerce/promising`, `N/currency`, `N/currentRecord`, `N/dataset`, `N/documentCapture`, `N/email`, `N/format`, `N/format/i18n`, `N/machineTranslation`, `N/record`, `N/recordContext`, `N/suiteAppInfo`, `N/translation` and `N/workbook`, besides the listed `N/http`, `N/https`, `N/llm`, `N/query`, `N/search` and `N/transaction`. Only some functions of a module carry one: `N/query` has `runSuiteQL.promise` but no `create.promise`, `N/https` has the request methods but no `createSecretKey.promise`.
- **`N/dataStore`, which Oracle lists, has none.** It loaded, and none of its functions carries `.promise`.
- **37 modules loaded with no promise member at all**: `N/dataStore` above, and `N/file` and `N/render` among the rest, which matches [server-promises-modules](server-promises-modules.md).
- **Three modules did not load**: `N/commerce/webSite`, `N/portlet` and `N/task/accountMigration` threw `MODULE_DOES_NOT_EXIST` in this account, so this run says nothing about them.

Whether a member works was not tested here: [server-promises-record](server-promises-record.md), [server-promises-modules](server-promises-modules.md) and [server-promises-other-modules](server-promises-other-modules.md) called the promise forms of `N/record`, `N/email`, `N/action`, `N/dataset`, `N/documentCapture`, `N/machineTranslation` and `N/currentRecord`, and each reached the real implementation: it resolved or rejected exactly as the synchronous call returned or threw. No member that exists has been seen to fail as "unsupported". So where a `.promise` member exists it is the platform's own; where it does not, calling it throws a `TypeError`. The run-time list, not Oracle's page, decides.

The list is the expected output (`server-promise-members.expect.json`), so a later NetSuite version that adds or drops a promise member reports drift.

## Decision

- C-043 is verified: Oracle's list is wrong for most modules; the platform decides by whether the member exists, and this page is the list.
- `noServerPromiseUnsupported` is inverted (maintainer decision): it now reports `<module>.<function>.promise(...)` in a server script only when this list has no `.promise` member for that function, a certain `TypeError`. A module that loaded with no promise member (`N/file`, `N/render`, `N/dataStore`, ...) has every `.promise` call reported; a module not in this run (it failed to load, or was not probed) is not reported, since nothing is known about it. It stays `error` in `recommended`. Its message, source comment, tests and README entry changed with it.
