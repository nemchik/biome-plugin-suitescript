# Of 71 calls without one required option in 17 modules, 61 are refused and 7 accepted (`error.create`, `search.createColumn`, `crypto.createDecipher`, `N/format/i18n`)

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-27
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/require-options-missing-more.js](../../../verification/probes/require-options-missing-more.js), run with `--param only=all`
- **Contradictions settled:** C-066 (with [require-options-missing-workbook](require-options-missing-workbook.md)); C-069; found C-068
- **Issue:** [#347](https://github.com/nemchik/biome-plugin-suitescript/issues/347)

## Test

```js
/**
 * Does a module function called without one of its required options throw (#347)?
 * `requireOptions` reports such a call as an error, on the word of the type
 * definitions. require-options-missing tested `N/format`, `N/render`, `N/url` and a
 * few functions of `N/record` and `N/search`. This is the rest of the modules that
 * only read or build objects in memory. The writing modules are in
 * require-options-missing-writing, `N/crypto/certificate` in
 * require-options-missing-certificates, and `N/dataset` and `N/workbook` in
 * require-options-missing-workbook.
 *
 * For each function: one call with all its required options (the control), then one
 * call per required option with only that one left out. A call that is accepted is as
 * much a result as an error: the rule would then report code that works. An error is
 * marked INCONCLUSIVE when the control fails with the same one, when it is a
 * permission error, or when a function is missing. A result is reported by its type
 * only, never its value.
 *
 * `--param only=all` runs every case. A module or a function, or how its name begins
 * (`N/record`, `N/workbook.createP`), runs only those, for a rerun when the time
 * budget skipped some.
 *
 * Every id, script id and name is made up, so nothing is found, changed or deleted:
 * `search.delete` and `query.delete` are given an id that does not exist, or none.
 * The secret key comes from the GUID in Oracle's own sample, as in
 * crypto-hmac-algorithms.
 *
 * No permission is declared, so it runs in the runner, and a control that needs one
 * ends in a permission error. Left out: `N/redirect` (an accepted call would redirect
 * the runner's own answer), `N/sso` (it creates a login token) and `N/ui/message` (a
 * client module).
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @timeout 120
 * @param only ^(all|N/[A-Za-z0-9/]+([.][A-Za-z0-9]+)?)$
 * @rule requireOptions
 */
define([], () => ({
    run({ only }) {
        const BUDGET_MS = 100000;
        const started = Date.now();
        const result = {};
        // Engine report: docs/verification/automation.md, "Engine report".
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
        const clean = (text) =>
            String(text)
                .replace(/https?:\/\/[^\s/]+/g, "<host>")
                .replace(/[\w.-]+\.netsuite\.com/gi, "<host>")
                .replace(/customrecord_\w+/gi, "<scratch type>")
                .replace(/\d{5,}/g, "<N>")
                .slice(0, 300);
        const failure = (e) => `THROWS: ${e?.name}: ${clean(e?.message)}`;

        // Each module is loaded when first used, so one that cannot load loses only its
        // cases, and a narrowed run loads only what it needs.
        const loaded = {};
        const notLoaded = {};
        result["modules not loaded"] = notLoaded;
        const load = (name, requireIt) => {
            notLoaded[name] = "neither callback ran before require returned";
            try {
                requireIt(
                    (module) => {
                        loaded[name] = module;
                        delete notLoaded[name];
                    },
                    (e) => {
                        notLoaded[name] = failure(e);
                    },
                );
            } catch (e) {
                notLoaded[name] = failure(e);
            }
        };
        const LOADERS = {
            "N/commerce/recordView": (ok, no) =>
                require(["N/commerce/recordView"], ok, no),
            "N/config": (ok, no) => require(["N/config"], ok, no),
            "N/crypto": (ok, no) => require(["N/crypto"], ok, no),
            "N/crypto/random": (ok, no) => require(["N/crypto/random"], ok, no),
            "N/currency": (ok, no) => require(["N/currency"], ok, no),
            "N/encode": (ok, no) => require(["N/encode"], ok, no),
            "N/error": (ok, no) => require(["N/error"], ok, no),
            "N/format/i18n": (ok, no) => require(["N/format/i18n"], ok, no),
            "N/pgp": (ok, no) => require(["N/pgp"], ok, no),
            "N/query": (ok, no) => require(["N/query"], ok, no),
            "N/runtime": (ok, no) => require(["N/runtime"], ok, no),
            "N/scriptTypes/restlet": (ok, no) =>
                require(["N/scriptTypes/restlet"], ok, no),
            "N/search": (ok, no) => require(["N/search"], ok, no),
            "N/suiteAppInfo": (ok, no) => require(["N/suiteAppInfo"], ok, no),
            "N/translation": (ok, no) => require(["N/translation"], ok, no),
            "N/ui/serverWidget": (ok, no) =>
                require(["N/ui/serverWidget"], ok, no),
            "N/xml": (ok, no) => require(["N/xml"], ok, no),
        };
        const use = (name) => {
            if (!(name in loaded) && !(name in notLoaded))
                load(name, LOADERS[name]);
            if (!loaded[name]) throw new Error(`${name} did not load`);
            return loaded[name];
        };

        const NO_SUCH_ID = 999999999;
        const NO_SUCH_SCRIPT = "customscript_ssv_no_such";
        const secretKey = () =>
            use("N/crypto").createSecretKey({
                encoding: "UTF_8",
                guid: "284CFB2D225B1D76FB94D150207E49DF",
            });

        // The module, the function, all its required options, and what differs from the
        // usual: `extra` options every call gets, `only` these options left out, or no control.
        const CASES = [
            [
                "N/commerce/recordView",
                "viewItems",
                () => ({ fields: ["itemid"], ids: [NO_SUCH_ID] }),
            ],
            [
                "N/commerce/recordView",
                "viewWebsite",
                () => ({ fields: ["internalid"], id: NO_SUCH_ID }),
            ],
            ["N/config", "load", () => ({ type: "companyinformation" })],
            [
                "N/crypto",
                "checkPasswordField",
                () => ({
                    fieldId: "custentity_ssv_no_such",
                    recordId: NO_SUCH_ID,
                    recordType: "customer",
                    value: "probe",
                }),
            ],
            [
                "N/crypto",
                "createCipher",
                () => ({ algorithm: "AES", key: secretKey() }),
            ],
            [
                "N/crypto",
                "createDecipher",
                () => ({
                    algorithm: "AES",
                    iv: "00000000000000000000000000000000",
                    key: secretKey(),
                }),
            ],
            ["N/crypto", "createHash", () => ({ algorithm: "SHA256" })],
            [
                "N/crypto",
                "createHmac",
                () => ({ algorithm: "SHA256", key: secretKey() }),
            ],
            ["N/crypto/random", "generateBytes", () => ({ size: 4 })],
            ["N/crypto/random", "generateInt", () => ({ max: 10 })],
            [
                "N/currency",
                "exchangeRate",
                () => ({ source: "USD", target: "EUR" }),
            ],
            [
                "N/encode",
                "convert",
                () => ({
                    inputEncoding: "UTF_8",
                    outputEncoding: "BASE_64",
                    string: "probe",
                }),
            ],
            [
                "N/error",
                "create",
                () => ({ message: "probe", name: "SSV_PROBE" }),
            ],
            [
                "N/format/i18n",
                "getCurrencyFormatter",
                () => ({ currency: "USD" }),
            ],
            [
                "N/format/i18n",
                "getPhoneNumberFormatter",
                () => ({ formatType: "E164" }),
            ],
            [
                "N/format/i18n",
                "getPhoneNumberParser",
                () => ({ defaultCountry: "ANDORRA" }),
            ],
            ["N/format/i18n", "spellOut", () => ({ locale: "en", number: 12 })],
            ["N/pgp", "createMessageData", () => ({ content: "probe" })],
            ["N/pgp", "createSigner", () => ({ algorithm: "SHA256", key: {} })],
            [
                "N/pgp",
                "loadKeyFromSecret",
                () => ({ secret: { scriptId: "custsecret_ssv_no_such" } }),
            ],
            ["N/pgp", "parseKey", () => ({ value: "probe" })],
            ["N/pgp", "parseMessage", () => ({ value: "probe" })],
            ["N/query", "create", () => ({ type: "customer" })],
            ["N/query", "createPeriod", () => ({ code: "LFY" })],
            [
                "N/query",
                "createRelativeDate",
                () => ({ dateId: "dago", value: 1 }),
            ],
            ["N/query", "delete", () => ({ id: "custworkbook_ssv_no_such" })],
            [
                "N/query",
                "listTables",
                () => ({ workbookId: "custworkbook_ssv_no_such" }),
            ],
            ["N/query", "load", () => ({ id: "custworkbook_ssv_no_such" })],
            ["N/query", "runSuiteQL", () => ({ query: "SELECT 1 FROM DUAL" })],
            [
                "N/query",
                "runSuiteQLPaged",
                () => ({ query: "SELECT 1 FROM DUAL" }),
            ],
            [
                "N/runtime",
                "isFeatureInEffect",
                () => ({ feature: "SUBSIDIARIES" }),
            ],
            [
                "N/scriptTypes/restlet",
                "createResponse",
                () => ({ content: "probe", contentType: "text/plain" }),
            ],
            ["N/search", "createColumn", () => ({ name: "internalid" })],
            [
                "N/search",
                "createFilter",
                () => ({ name: "internalid", operator: "anyof" }),
                { extra: () => ({ values: ["1"] }) },
            ],
            ["N/search", "delete", () => ({ id: "customsearch_ssv_no_such" })],
            ["N/search", "load", () => ({ id: "customsearch_ssv_no_such" })],
            [
                "N/suiteAppInfo",
                "isBundleInstalled",
                () => ({ bundleId: NO_SUCH_ID }),
            ],
            [
                "N/suiteAppInfo",
                "isSuiteAppInstalled",
                () => ({ suiteAppId: "com.example.ssvnosuch" }),
            ],
            [
                "N/suiteAppInfo",
                "listBundlesContainingScripts",
                () => ({ scriptIds: [NO_SUCH_SCRIPT] }),
            ],
            [
                "N/suiteAppInfo",
                "listSuiteAppsContainingScripts",
                () => ({ scriptIds: [NO_SUCH_SCRIPT] }),
            ],
            [
                "N/translation",
                "get",
                () => ({
                    collection: "custcollection_ssv_no_such",
                    key: "PROBE",
                }),
            ],
            [
                "N/translation",
                "load",
                () => ({
                    collections: [
                        {
                            alias: "probe",
                            collection: "custcollection_ssv_no_such",
                        },
                    ],
                }),
            ],
            [
                "N/translation",
                "selectLocale",
                () => ({ handle: {}, locale: "en_US" }),
            ],
            [
                "N/ui/serverWidget",
                "createAssistant",
                () => ({ title: "probe" }),
            ],
            ["N/ui/serverWidget", "createForm", () => ({ title: "probe" })],
            ["N/ui/serverWidget", "createList", () => ({ title: "probe" })],
            ["N/xml", "escape", () => ({ xmlText: "<probe>" })],
            [
                "N/xml",
                "validate",
                () => ({
                    xml: use("N/xml").Parser.fromString({ text: "<probe/>" }),
                    xsdFilePathOrId: "SuiteScripts/ssv_no_such.xsd",
                }),
            ],
            // Last, since a search over every record type may be slow.
            [
                "N/search",
                "duplicates",
                () => ({ type: "customer" }),
                { extra: () => ({ fields: { entityid: "ssvnosuchname" } }) },
            ],
            ["N/search", "global", () => ({ keywords: "ssvnosuchkeyword" })],
        ];

        const describe = (value) =>
            value === null || value === undefined
                ? `accepted, returned ${value}`
                : `accepted, returned a value of type ${typeof value}`;
        const OUT_OF_TIME = "SKIPPED: out of time";
        const late = () => Date.now() - started > BUDGET_MS;
        // NetSuite can add keys to the object it is given (automation.md, lesson 40): pass a copy.
        const call = (module, fn, options) => {
            if (late()) return OUT_OF_TIME;
            try {
                return describe(use(module)[fn]({ ...options }));
            } catch (e) {
                return failure(e);
            }
        };
        /** Marks an error that does not show that the option left out is required. */
        const judge = (outcome, control) => {
            if (!outcome.startsWith("THROWS")) return outcome;
            let why;
            if (outcome === control)
                why = "the control fails with the same error";
            else if (/permission/i.test(outcome)) why = "a permission error";
            else if (/^THROWS: TypeError: .*is not a function/.test(outcome)) {
                why = "a function is missing";
            } else if (
                (control === undefined || control === OUT_OF_TIME) &&
                !outcome.includes("SSS_MISSING_REQD_ARGUMENT")
            ) {
                why = "no control to compare with";
            }
            return why ? `INCONCLUSIVE, ${why}: ${outcome}` : outcome;
        };
        let matched = 0;
        for (const [module, fn, build, how = {}] of CASES) {
            const name = `${module}.${fn}`;
            if (only !== "all" && !name.startsWith(only)) continue;
            matched += 1;
            if (late()) {
                result[name] = OUT_OF_TIME;
                continue;
            }
            const out = {};
            result[name] = out;
            let required;
            let extra;
            try {
                if (typeof use(module)[fn] !== "function") {
                    out.inconclusive = "the function does not exist here";
                    continue;
                }
                required = build();
                extra = how.extra?.() ?? {};
            } catch (e) {
                out.inconclusive = `options not built: ${failure(e)}`;
                continue;
            }
            let control;
            if (how.control !== false) {
                control = call(module, fn, { ...extra, ...required });
                out["all required options (control)"] = control;
            }
            for (const option of how.only ?? Object.keys(required)) {
                const { [option]: _left, ...rest } = required;
                const outcome = call(module, fn, { ...extra, ...rest });
                out[`without ${option}`] = judge(outcome, control);
            }
        }
        if (matched === 0) result.matched = "no function starts with that name";
        return result;
    },
}));
```

## Results

```json
{
    "N/commerce/recordView.viewItems": {
        "all required options (control)": "THROWS: INVALID_VALUE_1_FOR_PARAMETER_2: Invalid value '999,999,999' for parameter 'ids'",
        "without fields": "THROWS: FIELD_1_CANNOT_BE_EMPTY: Field 'fields' cannot be empty",
        "without ids": "THROWS: FIELD_1_CANNOT_BE_EMPTY: Field 'ids' cannot be empty"
    },
    "N/commerce/recordView.viewWebsite": {
        "all required options (control)": "THROWS: INVALID_VALUE_1_FOR_PARAMETER_2: Invalid value '999,999,999' for parameter 'id'",
        "without fields": "THROWS: FIELD_1_CANNOT_BE_EMPTY: Field 'fields' cannot be empty",
        "without id": "THROWS: FIELD_1_CANNOT_BE_EMPTY: Field 'id' cannot be empty"
    },
    "N/config.load": {
        "all required options (control)": "THROWS: INSUFFICIENT_PERMISSION: Permission Violation: You need  the 'Set Up Company' permission to access this page. Please contact your account administrator.",
        "without type": "THROWS: SSS_MISSING_REQD_ARGUMENT: config.load: Missing a required argument: options.type"
    },
    "N/crypto.checkPasswordField": {
        "all required options (control)": "accepted, returned a value of type boolean",
        "without fieldId": "THROWS: SSS_MISSING_REQD_ARGUMENT: crypto.checkPasswordField: Missing a required argument: options.fieldId",
        "without recordId": "THROWS: SSS_MISSING_REQD_ARGUMENT: crypto.checkPasswordField: Missing a required argument: options.recordId",
        "without recordType": "THROWS: SSS_MISSING_REQD_ARGUMENT: crypto.checkPasswordField: Missing a required argument: options.recordType",
        "without value": "THROWS: SSS_MISSING_REQD_ARGUMENT: crypto.checkPasswordField: Missing a required argument: options.value"
    },
    "N/crypto.createCipher": {
        "all required options (control)": "accepted, returned a value of type object",
        "without algorithm": "THROWS: SSS_MISSING_REQD_ARGUMENT: crypto.createCipher: Missing a required argument: options.algorithm",
        "without key": "THROWS: SSS_MISSING_REQD_ARGUMENT: crypto.createCipher: Missing a required argument: options.key"
    },
    "N/crypto.createDecipher": {
        "all required options (control)": "accepted, returned a value of type object",
        "without algorithm": "THROWS: SSS_MISSING_REQD_ARGUMENT: crypto.createDecipher: Missing a required argument: options.algorithm",
        "without iv": "accepted, returned a value of type object",
        "without key": "THROWS: SSS_MISSING_REQD_ARGUMENT: crypto.createDecipher: Missing a required argument: options.key"
    },
    "N/crypto.createHash": {
        "all required options (control)": "accepted, returned a value of type object",
        "without algorithm": "THROWS: SSS_MISSING_REQD_ARGUMENT: crypto.createHash: Missing a required argument: options.algorithm"
    },
    "N/crypto.createHmac": {
        "all required options (control)": "accepted, returned a value of type object",
        "without algorithm": "THROWS: SSS_MISSING_REQD_ARGUMENT: crypto.createHmac: Missing a required argument: options.algorithm",
        "without key": "THROWS: SSS_MISSING_REQD_ARGUMENT: crypto.createHmac: Missing a required argument: options.key"
    },
    "N/crypto/random.generateBytes": {
        "all required options (control)": "accepted, returned a value of type object",
        "without size": "THROWS: SSS_MISSING_REQD_ARGUMENT: random.generateBytes: Missing a required argument: options.size"
    },
    "N/crypto/random.generateInt": {
        "all required options (control)": "accepted, returned a value of type number",
        "without max": "THROWS: SSS_MISSING_REQD_ARGUMENT: random.generateInt: Missing a required argument: options.max"
    },
    "N/currency.exchangeRate": {
        "all required options (control)": "accepted, returned a value of type number",
        "without source": "THROWS: SSS_MISSING_REQD_ARGUMENT: exchangeRate: Missing a required argument: source",
        "without target": "THROWS: SSS_MISSING_REQD_ARGUMENT: exchangeRate: Missing a required argument: target"
    },
    "N/encode.convert": {
        "all required options (control)": "accepted, returned a value of type string",
        "without inputEncoding": "THROWS: SSS_MISSING_REQD_ARGUMENT: decode.encode: Missing a required argument: inputEncoding",
        "without outputEncoding": "THROWS: SSS_MISSING_REQD_ARGUMENT: decode.encode: Missing a required argument: outputEncoding",
        "without string": "THROWS: SSS_MISSING_REQD_ARGUMENT: decode.encode: Missing a required argument: value"
    },
    "N/error.create": {
        "all required options (control)": "accepted, returned a value of type object",
        "without message": "accepted, returned a value of type object",
        "without name": "accepted, returned a value of type object"
    },
    "N/format/i18n.getCurrencyFormatter": {
        "all required options (control)": "accepted, returned a value of type object",
        "without currency": "THROWS: NEITHER_ARGUMENT_DEFINED: One of the following arguments is mandatory: currency, locale"
    },
    "N/format/i18n.getPhoneNumberFormatter": {
        "all required options (control)": "accepted, returned a value of type object",
        "without formatType": "accepted, returned a value of type object"
    },
    "N/format/i18n.getPhoneNumberParser": {
        "all required options (control)": "accepted, returned a value of type object",
        "without defaultCountry": "accepted, returned a value of type object"
    },
    "N/format/i18n.spellOut": {
        "all required options (control)": "accepted, returned a value of type string",
        "without locale": "accepted, returned a value of type string",
        "without number": "THROWS: SSS_MISSING_REQD_ARGUMENT: spellOut: Missing a required argument: number"
    },
    "N/pgp.createMessageData": {
        "all required options (control)": "accepted, returned a value of type object",
        "without content": "THROWS: SSS_MISSING_REQD_ARGUMENT: pgp.createMessageData: Missing a required argument: options.content"
    },
    "N/pgp.createSigner": {
        "all required options (control)": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: options.key",
        "without algorithm": "INCONCLUSIVE, the control fails with the same error: THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: options.key",
        "without key": "THROWS: SSS_MISSING_REQD_ARGUMENT: pgp.createSigner: Missing a required argument: options.key"
    },
    "N/pgp.loadKeyFromSecret": {
        "all required options (control)": "THROWS: REFERENCED_SECRET_IS_NOT_AVAILABLE: Referenced secret: 'custsecret_ssv_no_such' is not available.",
        "without secret": "THROWS: SSS_MISSING_REQD_ARGUMENT: pgp.loadKeyFromSecret: Missing a required argument: options.secret"
    },
    "N/pgp.parseKey": {
        "all required options (control)": "THROWS: PGP_NONSTANDARD_KEY_DOES_NOT_COMPLY_WITH_PGP_KEY_FORMAT: Non-standard: Key does not comply with PGP key format.",
        "without value": "THROWS: SSS_MISSING_REQD_ARGUMENT: pgp.parseKey: Missing a required argument: options.value"
    },
    "N/pgp.parseMessage": {
        "all required options (control)": "accepted, returned a value of type object",
        "without value": "THROWS: SSS_MISSING_REQD_ARGUMENT: pgp.parseMessage: Missing a required argument: options.value"
    },
    "N/query.create": {
        "all required options (control)": "THROWS: INVALID_SEARCH_TYPE: Invalid search type: customer",
        "without type": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: options.type"
    },
    "N/query.createPeriod": {
        "all required options (control)": "accepted, returned a value of type object",
        "without code": "THROWS: SSS_MISSING_REQD_ARGUMENT: query.createPeriod: Missing a required argument: options.code"
    },
    "N/query.createRelativeDate": {
        "all required options (control)": "accepted, returned a value of type object",
        "without dateId": "THROWS: SSS_MISSING_REQD_ARGUMENT: query.createRelativeDate: Missing a required argument: dateId",
        "without value": "THROWS: SSS_MISSING_REQD_ARGUMENT: query.createRelativeDate: Missing a required argument: value"
    },
    "N/query.delete": {
        "all required options (control)": "THROWS: SSS_RECORD_NOT_FOUND: Record with ID Resource not found was not found.",
        "without id": "THROWS: WRONG_PARAMETER_TYPE: Wrong parameter type: id is expected as String. "
    },
    "N/query.listTables": {
        "all required options (control)": "THROWS: SSS_RECORD_NOT_FOUND: Record with ID Resource not found was not found.",
        "without workbookId": "THROWS: WRONG_PARAMETER_TYPE: Wrong parameter type: workbookId is expected as string. "
    },
    "N/query.load": {
        "all required options (control)": "THROWS: SSS_RECORD_NOT_FOUND: Record with ID custworkbook_ssv_no_such was not found.",
        "without id": "THROWS: WRONG_PARAMETER_TYPE: Wrong parameter type: id is expected as String. "
    },
    "N/query.runSuiteQL": {
        "all required options (control)": "accepted, returned a value of type object",
        "without query": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: options.query"
    },
    "N/query.runSuiteQLPaged": {
        "all required options (control)": "accepted, returned a value of type object",
        "without query": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: options.query"
    },
    "N/runtime.isFeatureInEffect": {
        "all required options (control)": "accepted, returned a value of type boolean",
        "without feature": "THROWS: WRONG_PARAMETER_TYPE: Wrong parameter type: feature is expected as string. "
    },
    "N/scriptTypes/restlet.createResponse": {
        "all required options (control)": "accepted, returned a value of type object",
        "without content": "THROWS: SSS_MISSING_REQD_ARGUMENT: scriptTypes/restlet.createConfig: Missing a required argument: options.content",
        "without contentType": "THROWS: SSS_MISSING_REQD_ARGUMENT: scriptTypes/restlet.createConfig: Missing a required argument: options.contentType"
    },
    "N/search.createColumn": {
        "all required options (control)": "accepted, returned a value of type object",
        "without name": "accepted, returned a value of type object"
    },
    "N/search.createFilter": {
        "all required options (control)": "accepted, returned a value of type object",
        "without name": "THROWS: SSS_MISSING_REQD_ARGUMENT: search.createFilter: Missing a required argument: name",
        "without operator": "THROWS: SSS_MISSING_REQD_ARGUMENT: search.createFilter: Missing a required argument: operator"
    },
    "N/search.delete": {
        "all required options (control)": "THROWS: INVALID_SEARCH: That search or mass update does not exist.",
        "without id": "INCONCLUSIVE, the control fails with the same error: THROWS: INVALID_SEARCH: That search or mass update does not exist."
    },
    "N/search.duplicates": {
        "all required options (control)": "accepted, returned a value of type object",
        "without type": "THROWS: SSS_MISSING_REQD_ARGUMENT: search.duplicates: Missing a required argument: type"
    },
    "N/search.global": {
        "all required options (control)": "accepted, returned a value of type object",
        "without keywords": "THROWS: TypeError: execute on com.netledger.app.common.scripting.api.search.SearchApiV2.nlapiSearchGlobal failed due to: Cannot convert '{}'(language: JavaScript, type: Object) to Java type 'java.lang.String': Invalid or lossy primitive coercion."
    },
    "N/search.load": {
        "all required options (control)": "THROWS: INVALID_SEARCH: That search or mass update does not exist.",
        "without id": "INCONCLUSIVE, the control fails with the same error: THROWS: INVALID_SEARCH: That search or mass update does not exist."
    },
    "N/suiteAppInfo.isBundleInstalled": {
        "all required options (control)": "accepted, returned a value of type boolean",
        "without bundleId": "THROWS: SSS_MISSING_REQD_ARGUMENT: suiteAppInfo.isBundleInstalled: Missing a required argument: options.bundleId"
    },
    "N/suiteAppInfo.isSuiteAppInstalled": {
        "all required options (control)": "accepted, returned a value of type boolean",
        "without suiteAppId": "THROWS: SSS_MISSING_REQD_ARGUMENT: suiteAppInfo.isSuiteAppInstalled: Missing a required argument: options.suiteAppId"
    },
    "N/suiteAppInfo.listBundlesContainingScripts": {
        "all required options (control)": "accepted, returned a value of type object",
        "without scriptIds": "THROWS: SSS_MISSING_REQD_ARGUMENT: suiteAppInfo.listBundlesContainingScripts: Missing a required argument: options.scriptIds"
    },
    "N/suiteAppInfo.listSuiteAppsContainingScripts": {
        "all required options (control)": "accepted, returned a value of type object",
        "without scriptIds": "THROWS: SSS_MISSING_REQD_ARGUMENT: suiteAppInfo.listSuiteAppsContainingScripts: Missing a required argument: options.scriptIds"
    },
    "N/translation.get": {
        "all required options (control)": "THROWS: TRANSLATION_KEY_NOT_FOUND: Translation for key [PROBE] from collection [custcollection_ssv_no_such] could not be loaded.",
        "without collection": "THROWS: SSS_MISSING_REQD_ARGUMENT: translations.get: Missing a required argument: key",
        "without key": "THROWS: SSS_MISSING_REQD_ARGUMENT: translations.get: Missing a required argument: collection"
    },
    "N/translation.load": {
        "all required options (control)": "THROWS: SSS_MISSING_REQD_ARGUMENT: translations.load: Missing a required argument: collections.keys",
        "without collections": "THROWS: SSS_MISSING_REQD_ARGUMENT: translations.load: Missing a required argument: collections"
    },
    "N/translation.selectLocale": {
        "all required options (control)": "THROWS: TypeError: handle.toJSON is not a function",
        "without handle": "THROWS: SSS_MISSING_REQD_ARGUMENT: translations.localize: Missing a required argument: handle",
        "without locale": "THROWS: SSS_MISSING_REQD_ARGUMENT: translations.localize: Missing a required argument: locale"
    },
    "N/ui/serverWidget.createAssistant": {
        "all required options (control)": "accepted, returned a value of type object",
        "without title": "THROWS: SSS_MISSING_REQD_ARGUMENT: serverWidget.createAssistant: Missing a required argument: options.title"
    },
    "N/ui/serverWidget.createForm": {
        "all required options (control)": "accepted, returned a value of type object",
        "without title": "THROWS: SSS_MISSING_REQD_ARGUMENT: serverWidget.createForm: Missing a required argument: options.title"
    },
    "N/ui/serverWidget.createList": {
        "all required options (control)": "accepted, returned a value of type object",
        "without title": "THROWS: TypeError: execute on com.netledger.app.common.scripting.api.ui.serverWidget.ServerWidgetApiV2.nlapiCreateList failed due to: Cannot convert '{}'(language: JavaScript, type: Object) to Java type 'java.lang.String': Invalid or lossy primitive coercion."
    },
    "N/xml.escape": {
        "all required options (control)": "accepted, returned a value of type string",
        "without xmlText": "THROWS: WRONG_PARAMETER_TYPE: Wrong parameter type: xmlText is expected as string. "
    },
    "N/xml.validate": {
        "all required options (control)": "THROWS: RCRD_DSNT_EXIST: That record does not exist. path: SuiteScripts/ssv_no_such.xsd",
        "without xml": "THROWS: SSS_MISSING_REQD_ARGUMENT: validate: : Missing a required argument: xml",
        "without xsdFilePathOrId": "THROWS: SSS_MISSING_REQD_ARGUMENT: validate: : Missing a required argument: xsdFilePathOrId"
    },
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "modules not loaded": {}
}
```

Usage (governance units remaining before and after the run; information only, never part of the expected output):

```json
{
    "RESTlet": {
        "after": 4844,
        "before": 5000
    }
}
```

## Explanation

Each option the type definitions require was left out once, for 50 functions of 17 modules: 71 calls.

| Result                                   | Calls |
| ---------------------------------------- | ----- |
| Refused with `SSS_MISSING_REQD_ARGUMENT` | 46    |
| Refused with another error               | 15    |
| Accepted                                 | 7     |
| Inconclusive                             | 3     |

### Accepted

Accepted means that the call returned. Whether the returned object works later was not tested here. For `crypto.createDecipher` it does not: `final` throws ([crypto-decipher-without-iv](crypto-decipher-without-iv.md)). Nor does it for `search.createColumn`: the search throws `SSS_INVALID_SRCH_COL` ([accepted-without-option-used-later](accepted-without-option-used-later.md)).

| Function                              | Option left out  | Oracle's page                                                                                                                                         |
| ------------------------------------- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `crypto.createDecipher`               | `iv`             | [required](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4358650886.html)                                                     |
| `error.create`                        | `message`        | [required](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4243803203.html)                                                     |
| `error.create`                        | `name`           | [required](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4243803203.html)                                                     |
| `format/i18n.getPhoneNumberFormatter` | `formatType`     | [required, but its sample calls the function without options](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/article_20131717237.html) |
| `format/i18n.getPhoneNumberParser`    | `defaultCountry` | [optional](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/article_77132343780.html)                                                    |
| `format/i18n.spellOut`                | `locale`         | [required](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1549297222.html)                                                     |
| `search.createColumn`                 | `name`           | [required](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4345776927.html)                                                     |

The type definitions require all seven (C-066). Oracle's `error.create` page also says that a missing `message` or `name` throws `SSS_MISSING_REQD_ARGUMENT`; neither did.

### Refused with another error

| Function                           | Option left out | Error                      | Control                           |
| ---------------------------------- | --------------- | -------------------------- | --------------------------------- |
| `commerce/recordView.viewItems`    | `fields`        | `FIELD_1_CANNOT_BE_EMPTY`  | `INVALID_VALUE_1_FOR_PARAMETER_2` |
| `commerce/recordView.viewItems`    | `ids`           | `FIELD_1_CANNOT_BE_EMPTY`  | `INVALID_VALUE_1_FOR_PARAMETER_2` |
| `commerce/recordView.viewWebsite`  | `fields`        | `FIELD_1_CANNOT_BE_EMPTY`  | `INVALID_VALUE_1_FOR_PARAMETER_2` |
| `commerce/recordView.viewWebsite`  | `id`            | `FIELD_1_CANNOT_BE_EMPTY`  | `INVALID_VALUE_1_FOR_PARAMETER_2` |
| `format/i18n.getCurrencyFormatter` | `currency`      | `NEITHER_ARGUMENT_DEFINED` | accepted                          |
| `query.create`                     | `type`          | `SSS_INVALID_TYPE_ARG`     | `INVALID_SEARCH_TYPE`             |
| `query.delete`                     | `id`            | `WRONG_PARAMETER_TYPE`     | `SSS_RECORD_NOT_FOUND`            |
| `query.listTables`                 | `workbookId`    | `WRONG_PARAMETER_TYPE`     | `SSS_RECORD_NOT_FOUND`            |
| `query.load`                       | `id`            | `WRONG_PARAMETER_TYPE`     | `SSS_RECORD_NOT_FOUND`            |
| `query.runSuiteQL`                 | `query`         | `SSS_INVALID_TYPE_ARG`     | accepted                          |
| `query.runSuiteQLPaged`            | `query`         | `SSS_INVALID_TYPE_ARG`     | accepted                          |
| `runtime.isFeatureInEffect`        | `feature`       | `WRONG_PARAMETER_TYPE`     | accepted                          |
| `search.global`                    | `keywords`      | `TypeError`                | accepted                          |
| `ui/serverWidget.createList`       | `title`         | `TypeError`                | accepted                          |
| `xml.escape`                       | `xmlText`       | `WRONG_PARAMETER_TYPE`     | accepted                          |

The error for `getCurrencyFormatter` says "One of the following arguments is mandatory: currency, locale". [Oracle's page](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1558023369.html) says the same: each is required only if the other is not given. The type definitions have `currency` only, and require it. A call with `locale` alone was not tested here; it works ([currency-formatter-locale](currency-formatter-locale.md), C-068). `requireOptions` reports it for the missing `currency`, and [`noUnknownOptions`](../../rules/noUnknownOptions.md) for the `locale`, both false reports.

### Refused with `SSS_MISSING_REQD_ARGUMENT`

| Function                                      | Options, each left out alone                 |
| --------------------------------------------- | -------------------------------------------- |
| `config.load`                                 | `type`                                       |
| `crypto.checkPasswordField`                   | `fieldId`, `recordId`, `recordType`, `value` |
| `crypto.createCipher`                         | `algorithm`, `key`                           |
| `crypto.createDecipher`                       | `algorithm`, `key`                           |
| `crypto.createHash`                           | `algorithm`                                  |
| `crypto.createHmac`                           | `algorithm`, `key`                           |
| `crypto/random.generateBytes`                 | `size`                                       |
| `crypto/random.generateInt`                   | `max`                                        |
| `currency.exchangeRate`                       | `source`, `target`                           |
| `encode.convert`                              | `inputEncoding`, `outputEncoding`, `string`  |
| `format/i18n.spellOut`                        | `number`                                     |
| `pgp.createMessageData`                       | `content`                                    |
| `pgp.createSigner`                            | `key`                                        |
| `pgp.loadKeyFromSecret`                       | `secret`                                     |
| `pgp.parseKey`                                | `value`                                      |
| `pgp.parseMessage`                            | `value`                                      |
| `query.createPeriod`                          | `code`                                       |
| `query.createRelativeDate`                    | `dateId`, `value`                            |
| `scriptTypes/restlet.createResponse`          | `content`, `contentType`                     |
| `search.createFilter`                         | `name`, `operator`                           |
| `search.duplicates`                           | `type`                                       |
| `suiteAppInfo.isBundleInstalled`              | `bundleId`                                   |
| `suiteAppInfo.isSuiteAppInstalled`            | `suiteAppId`                                 |
| `suiteAppInfo.listBundlesContainingScripts`   | `scriptIds`                                  |
| `suiteAppInfo.listSuiteAppsContainingScripts` | `scriptIds`                                  |
| `translation.get`                             | `collection`, `key`                          |
| `translation.load`                            | `collections`                                |
| `translation.selectLocale`                    | `handle`, `locale`                           |
| `ui/serverWidget.createAssistant`             | `title`                                      |
| `ui/serverWidget.createForm`                  | `title`                                      |
| `xml.validate`                                | `xml`, `xsdFilePathOrId`                     |

The message names the option left out, except in three calls:

- `encode.convert` without `string` names `value`.
- `translation.get` without `collection` names `key`, and without `key` names `collection`.

### Inconclusive

In these the control failed with the same error, so they prove nothing about the option:

| Function           | Options left out | Error, with and without the option |
| ------------------ | ---------------- | ---------------------------------- |
| `pgp.createSigner` | `algorithm`      | `SSS_INVALID_TYPE_ARG`             |
| `search.delete`    | `id`             | `INVALID_SEARCH`                   |
| `search.load`      | `id`             | `INVALID_SEARCH`                   |

### Controls

34 of the 50 controls were accepted. The other 16 failed: most name something made up, and `config.load` ended in a permission error. Except in the inconclusive calls, the error without the option is another one than the control's. The control of `translation.load` threw `SSS_MISSING_REQD_ARGUMENT` too, for `collections.keys`, while the call without `collections` names `collections`. That control gave one collection with an `alias` and a `collection` and no `keys`: the type definitions make `keys` optional, and [Oracle's page](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1541708603.html) marks it "required", which is right (C-069).

It ran in a RESTlet, and every case ran. `require-options-missing-more.expect.json` holds the output of `--param only=all`; a run narrowed to one module or function differs from it.

## Decision

[`requireOptions`](../../rules/requireOptions.md) did not change with this page. It follows the type definitions, so today it reports all 71 calls:

- The seven accepted ones are false reports, if the returned object works. It does not for `crypto.createDecipher` without `iv` and `search.createColumn` without `name`, so those reports are right ([crypto-decipher-without-iv](crypto-decipher-without-iv.md), [accepted-without-option-used-later](accepted-without-option-used-later.md)). Whether they become requirement gaps in `scripts/typings-gaps.ts`, as `params` of `url.format` did (C-056), is the maintainer's decision.
- Of the 61 refused ones, 60 are right. The one for `getCurrencyFormatter` without `currency` is right only when `locale` is missing too, as it was here (C-068).
- The three inconclusive ones stay unverified.

The rule's comment and its page still call these functions unverified, except `crypto.createHmac` without `key`; they are to be updated with a change to the rule.
