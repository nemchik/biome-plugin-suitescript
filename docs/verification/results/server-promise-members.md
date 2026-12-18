# Which `N/` module functions carry a `.promise` member in a SuiteScript 2.1 server script

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-17
- **Method:** deployed RESTlet (the suitescript-verify runner), a writing probe (`@writes`)
- **Script type:** RESTlet
- **Probe:** [verification/probes/server-promise-members.js](../../../verification/probes/server-promise-members.js)
- **Contradictions settled:** C-043, C-049
- **Issue:** [#192](https://github.com/nemchik/biome-plugin-suitescript/issues/192)

Oracle's "Promises in SuiteScript 2.1 Server Scripts" says server-side promises work only in `N/dataStore`, `N/http`, `N/https`, `N/llm`, `N/query`, `N/search` and `N/transaction`, and that other modules' promise APIs "result in an error" (C-043). [server-promises-record](server-promises-record.md) and [server-promises-modules](server-promises-modules.md) showed the list is incomplete (`N/record` and `N/email` work) and that `N/file` and `N/render` have no `.promise` member, so calling one throws a `TypeError`. This probe asks the server for the whole picture. It loads every `N/` module the type definitions and the suitescript-verify package know (each with its own `require`, so a missing module is reported) and lists every property name of each, walked up the prototype chain so a member that is not enumerable or is inherited is seen; for each function it reads whether `.promise` is a function. Separately, it reads directly each of the 60 `<module>.<function>.promise` members the type definitions declare on a module-level function. It calls nothing.

It reads only module-level functions (`record.load`), not methods of the objects they return (`Record.save`, the methods of an `N/dataStore` collection): those are unverified. The same check, byte for byte, ran in a Suitelet ([server-promise-members-suitelet](server-promise-members-suitelet.md)) and by hand in a Scheduled script ([server-promise-members-scheduled](server-promise-members-scheduled.md)) and a Map/Reduce script ([server-promise-members-mapreduce](server-promise-members-mapreduce.md)); the four outputs are identical. An earlier run of this probe the same day listed members with `Object.keys` only; its `withPromise`, `none` and `failed` were the same as this run's.

## Test

```js
/**
 * Which `N/` modules' functions carry a `.promise` member in a 2.1 server
 * script? `noServerPromiseUnsupported` reports `<module>.<function>.promise(...)`
 * in a server script only where the server has no such member: its list
 * (`src/lib/server-promise-members.ts`) is this probe's expected output, so a
 * member this probe misses is a false report.
 *
 * This loads every module the type definitions and the suitescript-verify
 * package know (apart from `N/types` and the plug-in and script type
 * interfaces, which are not run-time modules) and, for each, lists every
 * property name with `Object.getOwnPropertyNames`, walked up the prototype
 * chain to `Object.prototype` or `Function.prototype`, so a member that is not
 * enumerable or is inherited is seen. For every function it reads whether
 * `.promise` is a function. It reports per module:
 *
 * - `withPromise`: the functions whose `.promise` is a function, and `none`,
 *   the modules where no function has one (the shape the rule's list is
 *   copied from);
 * - `without`: the functions with no `.promise` function;
 * - `nonFunctions`: the other property names (enums, constants);
 * - `notEnumerable`: the names the walk found that `Object.keys` misses;
 * - `readErrors`: any property whose read threw.
 *
 * Separately, `typings` checks every `<module>.<function>.promise` that the
 * installed type definitions (`@hitc/netsuite-types` 2026.2.11) declare on a
 * module-level function, listed in `TYPINGS` below from the `.d.ts` files
 * (an interface, type literal or namespace member named `promise` on an
 * exported value, re-exports followed; 60 entries). Each is read directly
 * (`typeof mod[fn]`, then `typeof mod[fn].promise`), whatever enumeration
 * shows, and reported as `function`, `undefined` (another `typeof` as itself),
 * `no such function`, or `module not loaded`.
 *
 * It reads only a module's own functions (`record.load`), not methods of the
 * objects they return (`Record.save`); the rule reports only the module-level
 * form. It calls nothing.
 *
 * Each module is loaded with its own `require` inside `run()`, never as a
 * `define` dependency, so a module the account lacks or a client-only module
 * is reported rather than stopping the host from loading.
 *
 * The check is the same code in server-promise-members-suitelet (a Suitelet)
 * and in the Scheduled and Map/Reduce script hand checks of #192; keep the
 * copies identical between the `check start` and `check end` comments.
 *
 * A writing probe only because several of these modules are classified as
 * writing (package guide, Modules); it reads property names only.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @rule noServerPromiseUnsupported
 * @contradiction C-043
 * @contradiction C-049
 */
define([], () => {
    // check start
    const TYPINGS = {
        "N/action": ["execute", "find", "get"],
        "N/currentRecord": ["get"],
        "N/dataset": ["describe", "load"],
        "N/documentCapture": [
            "documentToStructure",
            "documentToText",
            "getRemainingConcurrency",
            "getRemainingFreeUsage",
        ],
        "N/email": ["send", "sendBulk", "sendCampaignEvent"],
        "N/http": ["delete", "get", "post", "put", "request"],
        "N/https": [
            "createSecretKey",
            "createSecureString",
            "delete",
            "get",
            "post",
            "put",
            "request",
            "requestRestlet",
            "requestSuitelet",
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
            "getRemainingFreeEmbedUsage",
            "getRemainingFreeUsage",
            "getRemainingUsage",
            "reRank",
        ],
        "N/machineTranslation": ["translate"],
        "N/query": ["delete", "load", "runSuiteQL", "runSuiteQLPaged"],
        "N/record": [
            "attach",
            "copy",
            "create",
            "delete",
            "detach",
            "load",
            "submitFields",
            "transform",
        ],
        "N/search": [
            "create",
            "delete",
            "duplicates",
            "global",
            "load",
            "lookupFields",
        ],
        "N/transaction": ["void"],
    };

    const check = () => {
        const result = {
            failed: {},
            none: [],
            nonFunctions: {},
            notEnumerable: {},
            readErrors: {},
            typings: {},
            without: {},
            withPromise: {},
        };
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
        const loaded = {};
        const namesOf = (obj) => {
            const names = new Set();
            let level = obj;
            while (
                level !== null &&
                level !== undefined &&
                level !== Object.prototype &&
                level !== Function.prototype
            ) {
                for (const name of Object.getOwnPropertyNames(level))
                    names.add(name);
                level = Object.getPrototypeOf(level);
            }
            return [...names].sort();
        };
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
            loaded[name] = module;
            try {
                const names = namesOf(module);
                const keys = new Set(Object.keys(module ?? {}));
                const withPromise = [];
                const without = [];
                const nonFunctions = [];
                const readErrors = {};
                for (const key of names) {
                    try {
                        const value = module[key];
                        if (typeof value !== "function") nonFunctions.push(key);
                        else if (typeof value.promise === "function")
                            withPromise.push(key);
                        else without.push(key);
                    } catch (e) {
                        readErrors[key] = `THROWS: ${e.name}: ${e.message}`;
                    }
                }
                const hidden = names.filter((key) => !keys.has(key));
                if (withPromise.length) result.withPromise[name] = withPromise;
                else result.none.push(name);
                if (without.length) result.without[name] = without;
                if (nonFunctions.length)
                    result.nonFunctions[name] = nonFunctions;
                if (hidden.length) result.notEnumerable[name] = hidden;
                if (Object.keys(readErrors).length)
                    result.readErrors[name] = readErrors;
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

        for (const name of Object.keys(TYPINGS).sort()) {
            const states = {};
            for (const fn of TYPINGS[name]) {
                if (!Object.hasOwn(loaded, name)) {
                    states[fn] = "module not loaded";
                    continue;
                }
                try {
                    const kind = typeof loaded[name]?.[fn];
                    if (kind === "undefined") states[fn] = "no such function";
                    else if (kind !== "function")
                        states[fn] = `not a function: ${kind}`;
                    else states[fn] = typeof loaded[name][fn].promise;
                } catch (e) {
                    states[fn] = `THROWS: ${e.name}: ${e.message}`;
                }
            }
            result.typings[name] = states;
        }
        return result;
    };
    // check end

    return { run: () => check() };
});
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
    "nonFunctions": {
        "N/action": ["ALL_QUALIFIED_INSTANCES"],
        "N/cache": ["Scope"],
        "N/certificateControl": ["Operation", "Operator", "Type"],
        "N/compress": ["Type"],
        "N/config": ["Type"],
        "N/crypto": [
            "Encoding",
            "EncryptionAlg",
            "HashAlg",
            "Padding",
            "certificate"
        ],
        "N/crypto/certificate": ["HashAlg"],
        "N/dataStore": ["__esModule"],
        "N/documentCapture": [
            "DocumentType",
            "Feature",
            "FieldType",
            "Language"
        ],
        "N/encode": ["Encoding"],
        "N/error": ["Type"],
        "N/file": ["Encoding", "NameConflictResolution", "Type"],
        "N/format": ["Timezone", "Type", "i18n"],
        "N/format/i18n": [
            "Country",
            "Currency",
            "NegativeNumberFormat",
            "PhoneFieldMaxLength",
            "PhoneNumberFormatType",
            "SubsidiaryCountry"
        ],
        "N/http": ["CacheDuration", "Method", "RedirectType"],
        "N/https": [
            "CacheDuration",
            "Encoding",
            "HashAlg",
            "Method",
            "RedirectType",
            "clientCertificate"
        ],
        "N/keyControl": ["Operator"],
        "N/llm": [
            "ChatRole",
            "EmbedModelFamily",
            "ModelFamily",
            "ReRankModelFamily",
            "ReasoningEffort",
            "SafetyMode",
            "ToolParameterType",
            "Truncate",
            "Verbosity",
            "WebSearchContext"
        ],
        "N/log": ["LOG_LEVELS"],
        "N/machineTranslation": ["Language"],
        "N/pgp": ["CompressionAlgorithm", "Format"],
        "N/piremoval": ["Status"],
        "N/query": [
            "Aggregate",
            "DateId",
            "FieldContext",
            "MetadataProvider",
            "Operator",
            "PeriodAdjustment",
            "PeriodCode",
            "PeriodType",
            "RelativeDateRange",
            "ReturnType",
            "SortLocale",
            "Type"
        ],
        "N/record": ["Event", "Type"],
        "N/recordContext": ["ContextType"],
        "N/render": ["DataSource", "PrintMode"],
        "N/runtime": [
            "ContextType",
            "EnvType",
            "Permission",
            "accountId",
            "country",
            "envType",
            "executionContext",
            "processorCount",
            "queueCount",
            "version"
        ],
        "N/search": ["Operator", "Sort", "Summary", "Type"],
        "N/sftp": [
            "DEFAULT_PORT_NUMBER",
            "MAX_CONNECT_TIMEOUT",
            "MAX_PORT_NUMBER",
            "MIN_CONNECT_TIMEOUT",
            "MIN_PORT_NUMBER",
            "Sort"
        ],
        "N/task": [
            "ActionCondition",
            "DedupeEntityType",
            "DedupeMode",
            "MapReduceStage",
            "MasterSelectionMode",
            "TaskStatus",
            "TaskType"
        ],
        "N/task/accounting/recognition": ["TaskStatus", "TaskType"],
        "N/transaction": ["Type"],
        "N/translation": ["Locale"],
        "N/ui/message": ["Type"],
        "N/ui/serverWidget": [
            "AssistantSubmitAction",
            "FieldBreakType",
            "FieldDisplayType",
            "FieldLayoutType",
            "FieldType",
            "FormPageLinkType",
            "LayoutJustification",
            "ListStyle",
            "SublistDisplayType",
            "SublistType"
        ],
        "N/url": ["HostType"],
        "N/workbook": [
            "Aggregation",
            "AspectType",
            "ChartType",
            "ChildNodesSelector",
            "Color",
            "ComparisonType",
            "ConstantType",
            "Currency",
            "DateTimeHierarchy",
            "DateTimeProperty",
            "DescendantOrSelfNodesSelector",
            "ExpressionType",
            "FontSize",
            "FontStyle",
            "FontWeight",
            "Image",
            "Position",
            "Stacking",
            "TemporalUnit",
            "TextAlign",
            "TextDecorationLine",
            "TextDecorationStyle",
            "TotalLine",
            "Unit"
        ],
        "N/xml": ["NodeType", "Parser", "XPath"]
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
        "N/action": {
            "execute": "function",
            "find": "function",
            "get": "function"
        },
        "N/currentRecord": {
            "get": "function"
        },
        "N/dataset": {
            "describe": "function",
            "load": "function"
        },
        "N/documentCapture": {
            "documentToStructure": "function",
            "documentToText": "function",
            "getRemainingConcurrency": "function",
            "getRemainingFreeUsage": "function"
        },
        "N/email": {
            "send": "function",
            "sendBulk": "function",
            "sendCampaignEvent": "function"
        },
        "N/http": {
            "delete": "function",
            "get": "function",
            "post": "function",
            "put": "function",
            "request": "function"
        },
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
        },
        "N/llm": {
            "chat": "function",
            "chatStreamed": "function",
            "embed": "function",
            "evaluatePrompt": "function",
            "evaluatePromptStreamed": "function",
            "executePrompt": "function",
            "executePromptStreamed": "function",
            "generateText": "function",
            "generateTextStreamed": "function",
            "getRemainingFreeEmbedUsage": "function",
            "getRemainingFreeUsage": "function",
            "getRemainingUsage": "function",
            "reRank": "function"
        },
        "N/machineTranslation": {
            "translate": "function"
        },
        "N/query": {
            "delete": "function",
            "load": "function",
            "runSuiteQL": "function",
            "runSuiteQLPaged": "function"
        },
        "N/record": {
            "attach": "function",
            "copy": "function",
            "create": "function",
            "delete": "function",
            "detach": "function",
            "load": "function",
            "submitFields": "function",
            "transform": "function"
        },
        "N/search": {
            "create": "function",
            "delete": "function",
            "duplicates": "function",
            "global": "function",
            "load": "function",
            "lookupFields": "function"
        },
        "N/transaction": {
            "void": "function"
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
    },
    "without": {
        "N/action": ["executeBulk", "getBulkStatus"],
        "N/auth": ["changeEmail", "changePassword"],
        "N/cache": ["getCache"],
        "N/certificateControl": [
            "createCertificate",
            "deleteCertificate",
            "findCertificates",
            "findUsages",
            "loadCertificate",
            "lock",
            "unlock"
        ],
        "N/commerce/recordView": ["viewItems", "viewWebsite"],
        "N/commerce/webstore/order": ["createOrLoad", "save"],
        "N/commerce/webstore/shopper": [
            "constructor",
            "createCustomer",
            "createGuest",
            "getCurrentCustomer",
            "getCurrentShopper"
        ],
        "N/compress": ["createArchiver", "gunzip", "gzip"],
        "N/config": ["load"],
        "N/crypto": [
            "checkPasswordField",
            "createCipher",
            "createDecipher",
            "createHash",
            "createHmac",
            "createSecretKey"
        ],
        "N/crypto/certificate": [
            "_generateSignature",
            "createSigner",
            "createVerifier",
            "signXml",
            "verifyXmlSignature"
        ],
        "N/crypto/random": ["generateBytes", "generateInt", "generateUUID"],
        "N/dataStore": ["getCollection", "getDatastore"],
        "N/dataset": [
            "_loadInternal",
            "create",
            "createColumn",
            "createCondition",
            "createJoin",
            "createTranslation"
        ],
        "N/datasetLink": ["create"],
        "N/encode": ["_isValidEncoding", "convert"],
        "N/error": ["create"],
        "N/file": ["copy", "create", "delete", "load", "wrap"],
        "N/format": ["format", "parse"],
        "N/format/i18n": [
            "_formatPhoneNumberForModuleFormat",
            "_formatToE164",
            "_getCountryByCode",
            "getCurrencyFormatter",
            "getNumberFormatter",
            "getPhoneNumberFormatter",
            "getPhoneNumberParser",
            "spellOut"
        ],
        "N/http": ["getServerRequest", "getServerResponse"],
        "N/https": [
            "createSecretKey",
            "createSecureString",
            "getServerRequest",
            "getServerResponse"
        ],
        "N/https/clientCertificate": [
            "delete",
            "get",
            "post",
            "put",
            "request"
        ],
        "N/keyControl": [
            "createKey",
            "deleteKey",
            "findKeys",
            "loadKey",
            "lock",
            "unlock"
        ],
        "N/llm": [
            "createChatMessage",
            "createDocument",
            "createTool",
            "createToolParameter",
            "createToolResult"
        ],
        "N/log": ["audit", "debug", "emergency", "error"],
        "N/machineTranslation": ["createDocument"],
        "N/manufacturing/productionCharges": [
            "updateAllChargesToItemPurchasePrice",
            "updateChargesToCustomUnitCost",
            "updateChargesToItemPurchasePrice"
        ],
        "N/pgp": [
            "createConfig",
            "createMessageData",
            "createSigner",
            "createVerification",
            "loadKeyFromSecret",
            "parseKey",
            "parseMessage"
        ],
        "N/piremoval": [
            "createTask",
            "deleteTask",
            "getTaskStatus",
            "loadTask"
        ],
        "N/plugin": ["findImplementations", "loadImplementation"],
        "N/query": [
            "_checkOperatorArity",
            "_isRelativeDate",
            "create",
            "createPeriod",
            "createRelativeDate"
        ],
        "N/redirect": [
            "redirect",
            "toRecord",
            "toRecordTransform",
            "toSavedSearch",
            "toSavedSearchResult",
            "toSearch",
            "toSearchResult",
            "toSuitelet",
            "toTaskLink"
        ],
        "N/render": [
            "bom",
            "create",
            "glImpact",
            "mergeEmail",
            "packingSlip",
            "pickingTicket",
            "statement",
            "transaction",
            "xmlToPdf"
        ],
        "N/runtime": [
            "constructor",
            "getCurrentScript",
            "getCurrentSession",
            "getCurrentUser",
            "isFeatureInEffect",
            "isNextActive",
            "toJSON",
            "toString"
        ],
        "N/search": ["createColumn", "createFilter", "createSetting"],
        "N/sftp": ["createConnection"],
        "N/sso": ["generateSuiteSignOnToken"],
        "N/task": ["checkStatus", "create"],
        "N/task/accounting/recognition": ["checkStatus", "create"],
        "N/translation": ["selectLocale"],
        "N/ui/dialog": ["alert", "confirm", "create"],
        "N/ui/message": ["create"],
        "N/ui/serverWidget": [
            "_Button",
            "_Field",
            "_ListColumn",
            "_createForm",
            "createAssistant",
            "createForm",
            "createList"
        ],
        "N/url": [
            "format",
            "resolveDomain",
            "resolveRecord",
            "resolveScript",
            "resolveTaskLink"
        ],
        "N/util": [
            "deepExtend",
            "each",
            "extend",
            "isArray",
            "isAsyncFunction",
            "isBigInt",
            "isBoolean",
            "isDate",
            "isDecimal",
            "isDuration",
            "isError",
            "isFunction",
            "isInstant",
            "isMoney",
            "isNumber",
            "isNumberOrString",
            "isObject",
            "isPhoneNumber",
            "isPlainDate",
            "isPlainDateTime",
            "isPlainTime",
            "isPlainYearMonth",
            "isRegExp",
            "isString",
            "isTemporal",
            "isThenable",
            "nanoTime",
            "trim"
        ],
        "N/workbook": [
            "create",
            "createAspect",
            "createCalculatedMeasure",
            "createCategory",
            "createChart",
            "createChartAxis",
            "createColor",
            "createComplexRecordKey",
            "createConditionalFilter",
            "createConditionalFormat",
            "createConditionalFormatRule",
            "createConstant",
            "createCurrency",
            "createDataDimension",
            "createDataDimensionItem",
            "createDataMeasure",
            "createDimensionSelector",
            "createDuration",
            "createExpression",
            "createFieldContext",
            "createFontSize",
            "createLegend",
            "createLimitingFilter",
            "createMeasureSelector",
            "createMeasureValueSelector",
            "createPathSelector",
            "createPivot",
            "createPivotAxis",
            "createPositionPercent",
            "createPositionUnits",
            "createPositionValues",
            "createRange",
            "createReportStyle",
            "createReportStyleRule",
            "createSection",
            "createSeries",
            "createSimpleRecordKey",
            "createSort",
            "createSortByDataDimensionItem",
            "createSortByMeasure",
            "createSortDefinition",
            "createStyle",
            "createTable",
            "createTableColumn",
            "createTableColumnCondition",
            "createTableColumnFilter",
            "createTranslation"
        ],
        "N/workflow": ["initiate", "trigger"],
        "N/xml": ["escape", "validate"]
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
- **`N/dataStore`, which Oracle lists, has no module-level promise member.** It loaded, and neither of its functions (`getCollection`, `getDatastore`) carries `.promise`. Whether the methods of the objects they return have promise forms was not read; this says nothing about them.
- **37 modules loaded with no promise member at all**: `N/dataStore` above, and `N/file` and `N/render` among the rest, which matches [server-promises-modules](server-promises-modules.md).
- **Three modules did not load**: `N/commerce/webSite`, `N/portlet` and `N/task/accountMigration` threw `MODULE_DOES_NOT_EXIST` in this account, so this run says nothing about them.

The list is complete for module-level functions. The prototype-chain walk found only three names `Object.keys` misses (`notEnumerable`): `constructor` on `N/commerce/webstore/shopper` and `N/runtime`, and `__esModule` on `N/dataStore`; none carries `.promise`. No property read threw (`readErrors` is empty).

The type definitions declare 60 module-level `.promise` members. 58 exist on the server. `https.createSecretKey.promise` and `https.createSecureString.promise` do not: read directly, each is `undefined`, so calling one throws a `TypeError`. Oracle's `N/https` module page lists no promise form for either (it lists one for `delete`, `get`, `post`, `put`, `request`, `requestRestlet` and `requestSuitelet`), so the type definitions alone are wrong (C-049).

Whether a member works was not tested here: [server-promises-record](server-promises-record.md), [server-promises-modules](server-promises-modules.md) and [server-promises-other-modules](server-promises-other-modules.md) called the promise forms of `N/record`, `N/email`, `N/action`, `N/dataset`, `N/documentCapture`, `N/machineTranslation` and `N/currentRecord`, and each reached the real implementation: it resolved or rejected exactly as the synchronous call returned or threw. No member that exists has been seen to fail as "unsupported". So where a `.promise` member exists it is the platform's own; where it does not, calling it throws a `TypeError`. The run-time list, not Oracle's page, decides.

The same list came from RESTlet, Suitelet, Scheduled and Map/Reduce scripts. The other server script types were not run; C-043 records the maintainer's accepted extrapolation (unverified) to them.

The output is the expected output (`server-promise-members.expect.json`), so a later NetSuite version that adds or drops a promise member reports drift.

## Decision

- C-043 is verified: Oracle's list is wrong for most modules; the platform decides by whether the member exists, and this page is the list, for module-level functions. Object methods are unverified.
- C-049 is verified: the type definitions declare `https.createSecretKey.promise` and `https.createSecureString.promise`, which the server lacks. `noServerPromiseUnsupported` already reports both in a server script (the list has neither). Reported upstream as [typings-suitescript-2.1#495](https://github.com/headintheclouddev/typings-suitescript-2.1/issues/495).
- `noServerPromiseUnsupported` is inverted (maintainer decision): it reports `<module>.<function>.promise(...)` in a server script only when this list has no `.promise` member for that function, a certain `TypeError` in the four script types run. A module that loaded with no promise member (`N/file`, `N/render`, `N/dataStore`, ...) has every module-level `.promise` call reported; a module not in this run (it failed to load, or was not probed) is not reported, since nothing is known about it. It also reports in the server script types not run here (C-043). It stays `error` in `recommended`. The list data is unchanged by this run: `withPromise`, `none` and `failed` equal the earlier run's.
- The expected output is rewritten from this run's `result`, with the new keys.
