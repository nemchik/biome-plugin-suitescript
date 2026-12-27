# Of 81 calls without one required option in `N/record`, `N/file`, `N/http`, `N/https`, `N/task`, `N/llm` and 11 more modules, 78 are refused and none accepted

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-27
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/require-options-missing-writing.js](../../../verification/probes/require-options-missing-writing.js), run with `--param only=all`
- **Contradictions settled:** C-072
- **Issue:** [#347](https://github.com/nemchik/biome-plugin-suitescript/issues/347)

## Test

```js
/**
 * Does a module function called without one of its required options throw (#347)?
 * `requireOptions` reports such a call as an error, on the word of the type
 * definitions. require-options-missing tested `N/format`, `N/render`, `N/url` and a
 * few functions of `N/record` and `N/search`. This is the functions of the modules
 * the runner classes as writing, and the writing functions of `N/record`.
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
 * Nothing is written, sent or fetched, even if every call is accepted:
 * - a delete, copy, load or attach names an id that does not exist, and
 *   `N/record` only the scratch record type, never a standard record;
 * - `file.create`, `record.create` and `task.create` build an object that is never
 *   saved or submitted;
 * - a request is given the URL `probe`, which has no host to reach. So where
 *   NetSuite checks the URL before the option left out, both calls end in the same
 *   error. `requestSuiteTalkRest` has no control, which would call the account.
 * `https.post` without `body` is tested elsewhere, so only its `url` is here.
 *
 * Left out, because an accepted call would do something: `N/auth`, `N/email`,
 * `N/sftp`, `N/transaction`, `N/workflow`, `N/manufacturing/productionCharges`,
 * `action.execute` and `executeBulk`, the functions of `N/llm` and
 * `N/machineTranslation` that call the service, creating a certificate, and deleting a
 * certificate, a key or a personal information removal task.
 *
 * `@writes` because the package classes these modules as writing. It declares no
 * permission, so its execution role is the scratch-only one other probes use.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @timeout 45
 * @param only ^(all|N/[A-Za-z0-9/]+([.][A-Za-z0-9]+)?)$
 * @rule requireOptions
 */
define([], () => ({
    run({ only }, { scratch }) {
        const BUDGET_MS = 25000;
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
            "N/action": (ok, no) => require(["N/action"], ok, no),
            "N/cache": (ok, no) => require(["N/cache"], ok, no),
            "N/certificateControl": (ok, no) =>
                require(["N/certificateControl"], ok, no),
            "N/compress": (ok, no) => require(["N/compress"], ok, no),
            "N/documentCapture": (ok, no) =>
                require(["N/documentCapture"], ok, no),
            "N/file": (ok, no) => require(["N/file"], ok, no),
            "N/http": (ok, no) => require(["N/http"], ok, no),
            "N/https": (ok, no) => require(["N/https"], ok, no),
            "N/https/clientCertificate": (ok, no) =>
                require(["N/https/clientCertificate"], ok, no),
            "N/keyControl": (ok, no) => require(["N/keyControl"], ok, no),
            "N/llm": (ok, no) => require(["N/llm"], ok, no),
            "N/machineTranslation": (ok, no) =>
                require(["N/machineTranslation"], ok, no),
            "N/piremoval": (ok, no) => require(["N/piremoval"], ok, no),
            "N/plugin": (ok, no) => require(["N/plugin"], ok, no),
            "N/record": (ok, no) => require(["N/record"], ok, no),
            "N/task": (ok, no) => require(["N/task"], ok, no),
            "N/task/accounting/recognition": (ok, no) =>
                require(["N/task/accounting/recognition"], ok, no),
        };
        const use = (name) => {
            if (!(name in loaded) && !(name in notLoaded))
                load(name, LOADERS[name]);
            if (!loaded[name]) throw new Error(`${name} did not load`);
            return loaded[name];
        };

        const NO_SUCH_ID = 999999999;
        const type = scratch.recordType;
        const noSuchRecord = () => ({ id: NO_SUCH_ID, type });
        const NO_HOST = "probe";
        const certId = "custcertificate_ssv_no_such";
        const textFile = () =>
            use("N/file").create({
                contents: "probe",
                fileType: "PLAINTEXT",
                name: `${scratch.prefix}never-saved.txt`,
            });

        // The module, the function, all its required options, and what differs from the
        // usual: `extra` options every call gets, `only` these options left out, or no control.
        const CASES = [
            [
                "N/record",
                "attach",
                () => ({ record: noSuchRecord(), to: noSuchRecord() }),
            ],
            ["N/record", "copy", noSuchRecord],
            ["N/record", "create", () => ({ type })],
            ["N/record", "delete", noSuchRecord],
            [
                "N/record",
                "detach",
                () => ({ from: noSuchRecord(), record: noSuchRecord() }),
            ],
            [
                "N/record",
                "submitFields",
                () => ({ ...noSuchRecord(), values: { name: "probe" } }),
            ],
            [
                "N/record",
                "transform",
                () => ({ fromId: NO_SUCH_ID, fromType: type, toType: type }),
            ],
            ["N/task", "checkStatus", () => ({ taskId: "SSV_NO_SUCH_TASK" })],
            ["N/task", "create", () => ({ taskType: "SCHEDULED_SCRIPT" })],
            [
                "N/task/accounting/recognition",
                "checkStatus",
                () => ({ taskId: "SSV_NO_SUCH_TASK" }),
            ],
            [
                "N/task/accounting/recognition",
                "create",
                () => ({
                    taskType: Object.values(
                        use("N/task/accounting/recognition").TaskType,
                    )[0],
                }),
            ],
            ["N/action", "find", () => ({ recordType: "salesorder" })],
            [
                "N/action",
                "get",
                () => ({ recordType: "salesorder" }),
                { extra: () => ({ id: "approve" }) },
            ],
            ["N/cache", "getCache", () => ({ name: "ssv_probe" })],
            [
                "N/certificateControl",
                "loadCertificate",
                () => ({ scriptId: certId }),
            ],
            [
                "N/compress",
                "gunzip",
                () => ({ file: use("N/compress").gzip({ file: textFile() }) }),
            ],
            ["N/compress", "gzip", () => ({ file: textFile() })],
            ["N/documentCapture", "parseResult", () => ({ file: textFile() })],
            [
                "N/file",
                "copy",
                () => ({
                    conflictResolution: "FAIL",
                    folder: scratch.folderId,
                    id: NO_SUCH_ID,
                }),
            ],
            [
                "N/file",
                "create",
                () => ({
                    fileType: "PLAINTEXT",
                    name: `${scratch.prefix}never-saved.txt`,
                }),
                { extra: () => ({ contents: "probe" }) },
            ],
            ["N/file", "delete", () => ({ id: NO_SUCH_ID })],
            ["N/http", "delete", () => ({ url: NO_HOST })],
            ["N/http", "post", () => ({ body: "probe", url: NO_HOST })],
            ["N/http", "put", () => ({ body: "probe", url: NO_HOST })],
            ["N/http", "request", () => ({ method: "GET", url: NO_HOST })],
            ["N/https", "createSecureString", () => ({ input: "probe" })],
            ["N/https", "delete", () => ({ url: NO_HOST })],
            [
                "N/https",
                "post",
                () => ({ body: "probe", url: NO_HOST }),
                { only: ["url"] },
            ],
            ["N/https", "put", () => ({ body: "probe", url: NO_HOST })],
            ["N/https", "request", () => ({ method: "GET", url: NO_HOST })],
            [
                "N/https",
                "requestRestlet",
                () => ({
                    deploymentId: "customdeploy_ssv_no_such",
                    scriptId: "customscript_ssv_no_such",
                }),
            ],
            [
                "N/https",
                "requestSuiteTalkRest",
                () => ({ url: NO_HOST }),
                { control: false },
            ],
            [
                "N/https/clientCertificate",
                "delete",
                () => ({ certId, url: NO_HOST }),
            ],
            [
                "N/https/clientCertificate",
                "get",
                () => ({ certId, url: NO_HOST }),
            ],
            [
                "N/https/clientCertificate",
                "post",
                () => ({ body: "probe", certId, url: NO_HOST }),
            ],
            [
                "N/https/clientCertificate",
                "put",
                () => ({ body: "probe", certId, url: NO_HOST }),
            ],
            [
                "N/https/clientCertificate",
                "request",
                () => ({ certId, method: "GET", url: NO_HOST }),
            ],
            [
                "N/keyControl",
                "loadKey",
                () => ({ scriptId: "custkey_ssv_no_such" }),
            ],
            [
                "N/llm",
                "createChatMessage",
                () => ({ role: "USER", text: "probe" }),
            ],
            ["N/llm", "createDocument", () => ({ data: "probe", id: "probe" })],
            [
                "N/llm",
                "createTool",
                () => ({
                    description: "probe",
                    name: "probe",
                    parameters: [
                        use("N/llm").createToolParameter({
                            description: "probe",
                            name: "probe",
                            type: "STRING",
                        }),
                    ],
                }),
            ],
            [
                "N/llm",
                "createToolParameter",
                () => ({ description: "probe", name: "probe", type: "STRING" }),
            ],
            [
                "N/llm",
                "createToolResult",
                () => ({
                    call: { name: "probe", parameters: {} },
                    outputs: [{ result: "probe" }],
                }),
            ],
            [
                "N/machineTranslation",
                "createDocument",
                () => ({ id: "probe", text: "probe" }),
            ],
            ["N/piremoval", "getTaskStatus", () => ({ id: NO_SUCH_ID })],
            ["N/piremoval", "loadTask", () => ({ id: NO_SUCH_ID })],
            [
                "N/plugin",
                "findImplementations",
                () => ({ type: "customscript_ssv_no_such" }),
            ],
            [
                "N/plugin",
                "loadImplementation",
                () => ({ type: "customscript_ssv_no_such" }),
            ],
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
    "N/action.find": {
        "all required options (control)": "accepted, returned a value of type object",
        "without recordType": "THROWS: SSS_MISSING_REQD_ARGUMENT: action.find: Missing a required argument: recordType"
    },
    "N/action.get": {
        "all required options (control)": "accepted, returned a value of type function",
        "without recordType": "THROWS: SSS_MISSING_REQD_ARGUMENT: action.get: Missing a required argument: recordType"
    },
    "N/cache.getCache": {
        "all required options (control)": "accepted, returned a value of type object",
        "without name": "THROWS: WRONG_PARAMETER_TYPE: Wrong parameter type: options.name is expected as string. "
    },
    "N/certificateControl.loadCertificate": {
        "all required options (control)": "THROWS: INSUFFICIENT_PERMISSION: Permission Violation: You need  the 'Lists -> Certificate access' permission to access this page. Please contact your account administrator.",
        "without scriptId": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: scriptId"
    },
    "N/compress.gunzip": {
        "all required options (control)": "accepted, returned a value of type object",
        "without file": "THROWS: SSS_MISSING_REQD_ARGUMENT: gunzip: Missing a required argument: options.file"
    },
    "N/compress.gzip": {
        "all required options (control)": "accepted, returned a value of type object",
        "without file": "THROWS: SSS_MISSING_REQD_ARGUMENT: gzip: Missing a required argument: options.file"
    },
    "N/documentCapture.parseResult": {
        "all required options (control)": "THROWS: UNSUPPORTED_FILE_TYPE_1_USE_2: Unsupported file type: PLAINTEXT. Use JSON instead.",
        "without file": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: file"
    },
    "N/file.copy": {
        "all required options (control)": "THROWS: FILE_DOES_NOT_EXIST_OR_YOU_DON_T_HAVE_ACCESS_TO_THE_FILE: File does not exist or you don't have access to the file",
        "without conflictResolution": "INCONCLUSIVE, the control fails with the same error: THROWS: FILE_DOES_NOT_EXIST_OR_YOU_DON_T_HAVE_ACCESS_TO_THE_FILE: File does not exist or you don't have access to the file",
        "without folder": "THROWS: SSS_MISSING_REQD_ARGUMENT: file.copy: Missing a required argument: folder",
        "without id": "THROWS: SSS_MISSING_REQD_ARGUMENT: file.copy: Missing a required argument: id"
    },
    "N/file.create": {
        "all required options (control)": "accepted, returned a value of type object",
        "without fileType": "THROWS: SSS_MISSING_REQD_ARGUMENT: file.create: Missing a required argument: fileType",
        "without name": "THROWS: SSS_MISSING_REQD_ARGUMENT: file.create: Missing a required argument: name"
    },
    "N/file.delete": {
        "all required options (control)": "accepted, returned undefined",
        "without id": "THROWS: TypeError: execute on com.netledger.app.common.scripting.api.file.FileApiCommonInterfaceV2.nlapiDeleteFile failed due to: Cannot convert '{}'(language: JavaScript, type: Object) to Java type 'int': Invalid or lossy primitive coercion."
    },
    "N/http.delete": {
        "all required options (control)": "THROWS: SSS_INVALID_URL: The URL must be a fully qualified HTTP/HTTPS URL.",
        "without url": "THROWS: SSS_MISSING_REQD_ARGUMENT: checkParams: Missing a required argument: options.url"
    },
    "N/http.post": {
        "all required options (control)": "THROWS: SSS_INVALID_URL: The URL must be a fully qualified HTTP/HTTPS URL.",
        "without body": "THROWS: SSS_MISSING_REQD_ARGUMENT: checkParams: Missing a required argument: options.body",
        "without url": "THROWS: SSS_MISSING_REQD_ARGUMENT: checkParams: Missing a required argument: options.url"
    },
    "N/http.put": {
        "all required options (control)": "THROWS: SSS_INVALID_URL: The URL must be a fully qualified HTTP/HTTPS URL.",
        "without body": "THROWS: SSS_MISSING_REQD_ARGUMENT: checkParams: Missing a required argument: options.body",
        "without url": "THROWS: SSS_MISSING_REQD_ARGUMENT: checkParams: Missing a required argument: options.url"
    },
    "N/http.request": {
        "all required options (control)": "THROWS: SSS_INVALID_URL: The URL must be a fully qualified HTTP/HTTPS URL.",
        "without method": "THROWS: SSS_MISSING_REQD_ARGUMENT: checkParams: Missing a required argument: options.method",
        "without url": "THROWS: SSS_MISSING_REQD_ARGUMENT: checkParams: Missing a required argument: options.url"
    },
    "N/https.createSecureString": {
        "all required options (control)": "accepted, returned a value of type object",
        "without input": "THROWS: SSS_MISSING_REQD_ARGUMENT: https.createSecureString: Missing a required argument: options.input"
    },
    "N/https.delete": {
        "all required options (control)": "THROWS: SSS_INVALID_URL: The URL must be a fully qualified HTTPS URL.",
        "without url": "THROWS: SSS_MISSING_REQD_ARGUMENT: request: Missing a required argument: options.url"
    },
    "N/https.post": {
        "all required options (control)": "THROWS: SSS_INVALID_URL: The URL must be a fully qualified HTTPS URL.",
        "without url": "THROWS: SSS_MISSING_REQD_ARGUMENT: request: Missing a required argument: options.url"
    },
    "N/https.put": {
        "all required options (control)": "THROWS: SSS_INVALID_URL: The URL must be a fully qualified HTTPS URL.",
        "without body": "INCONCLUSIVE, the control fails with the same error: THROWS: SSS_INVALID_URL: The URL must be a fully qualified HTTPS URL.",
        "without url": "THROWS: SSS_MISSING_REQD_ARGUMENT: request: Missing a required argument: options.url"
    },
    "N/https.request": {
        "all required options (control)": "THROWS: SSS_INVALID_URL: The URL must be a fully qualified HTTPS URL.",
        "without method": "INCONCLUSIVE, the control fails with the same error: THROWS: SSS_INVALID_URL: The URL must be a fully qualified HTTPS URL.",
        "without url": "THROWS: SSS_MISSING_REQD_ARGUMENT: request: Missing a required argument: options.url"
    },
    "N/https.requestRestlet": {
        "all required options (control)": "THROWS: INVALID_ID: You have provided an invalid script id or internal id: customscript_ssv_no_such",
        "without deploymentId": "THROWS: SSS_MISSING_REQD_ARGUMENT: requestRestlet: Missing a required argument: options.deploymentId",
        "without scriptId": "THROWS: SSS_MISSING_REQD_ARGUMENT: requestRestlet: Missing a required argument: options.scriptId"
    },
    "N/https.requestSuiteTalkRest": {
        "without url": "THROWS: SSS_MISSING_REQD_ARGUMENT: requestSuiteTalkRest: Missing a required argument: options.url"
    },
    "N/https/clientCertificate.delete": {
        "all required options (control)": "THROWS: INSUFFICIENT_PERMISSION: Permission Violation: You need  the 'Lists -> Certificate access' permission to access this page. Please contact your account administrator.",
        "without certId": "THROWS: SSS_MISSING_REQD_ARGUMENT: DELETE: Missing a required argument: certId",
        "without url": "THROWS: SSS_MISSING_REQD_ARGUMENT: DELETE: Missing a required argument: url"
    },
    "N/https/clientCertificate.get": {
        "all required options (control)": "THROWS: INSUFFICIENT_PERMISSION: Permission Violation: You need  the 'Lists -> Certificate access' permission to access this page. Please contact your account administrator.",
        "without certId": "THROWS: SSS_MISSING_REQD_ARGUMENT: GET: Missing a required argument: certId",
        "without url": "THROWS: SSS_MISSING_REQD_ARGUMENT: GET: Missing a required argument: url"
    },
    "N/https/clientCertificate.post": {
        "all required options (control)": "THROWS: INSUFFICIENT_PERMISSION: Permission Violation: You need  the 'Lists -> Certificate access' permission to access this page. Please contact your account administrator.",
        "without body": "THROWS: SSS_MISSING_REQD_ARGUMENT: POST: Missing a required argument: body",
        "without certId": "THROWS: SSS_MISSING_REQD_ARGUMENT: POST: Missing a required argument: certId",
        "without url": "THROWS: SSS_MISSING_REQD_ARGUMENT: POST: Missing a required argument: url"
    },
    "N/https/clientCertificate.put": {
        "all required options (control)": "THROWS: INSUFFICIENT_PERMISSION: Permission Violation: You need  the 'Lists -> Certificate access' permission to access this page. Please contact your account administrator.",
        "without body": "THROWS: SSS_MISSING_REQD_ARGUMENT: PUT: Missing a required argument: body",
        "without certId": "THROWS: SSS_MISSING_REQD_ARGUMENT: PUT: Missing a required argument: certId",
        "without url": "THROWS: SSS_MISSING_REQD_ARGUMENT: PUT: Missing a required argument: url"
    },
    "N/https/clientCertificate.request": {
        "all required options (control)": "THROWS: INSUFFICIENT_PERMISSION: Permission Violation: You need  the 'Lists -> Certificate access' permission to access this page. Please contact your account administrator.",
        "without certId": "THROWS: SSS_MISSING_REQD_ARGUMENT: GET: Missing a required argument: certId",
        "without method": "THROWS: SSS_MISSING_REQD_ARGUMENT: request: Missing a required argument: method",
        "without url": "THROWS: SSS_MISSING_REQD_ARGUMENT: GET: Missing a required argument: url"
    },
    "N/keyControl.loadKey": {
        "all required options (control)": "THROWS: INSUFFICIENT_PERMISSION: Permission Violation: You need  the 'Lists -> Key access' permission to access this page. Please contact your account administrator.",
        "without scriptId": "THROWS: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: scriptId"
    },
    "N/llm.createChatMessage": {
        "all required options (control)": "accepted, returned a value of type object",
        "without role": "THROWS: SSS_MISSING_REQD_ARGUMENT: llm.createChatMessage: Missing a required argument: options.role",
        "without text": "THROWS: SSS_MISSING_REQD_ARGUMENT: llm.createChatMessage: Missing a required argument: options.text"
    },
    "N/llm.createDocument": {
        "all required options (control)": "accepted, returned a value of type object",
        "without data": "THROWS: SSS_MISSING_REQD_ARGUMENT: llm.createDocument: Missing a required argument: options.data",
        "without id": "THROWS: SSS_MISSING_REQD_ARGUMENT: llm.createDocument: Missing a required argument: options.id"
    },
    "N/llm.createTool": {
        "all required options (control)": "accepted, returned a value of type object",
        "without description": "THROWS: SSS_MISSING_REQD_ARGUMENT: llm.createTool: Missing a required argument: options.description",
        "without name": "THROWS: SSS_MISSING_REQD_ARGUMENT: llm.createTool: Missing a required argument: options.name",
        "without parameters": "THROWS: SSS_MISSING_REQD_ARGUMENT: llm.createTool: Missing a required argument: options.parameters"
    },
    "N/llm.createToolParameter": {
        "all required options (control)": "accepted, returned a value of type object",
        "without description": "THROWS: SSS_MISSING_REQD_ARGUMENT: llm.createToolParameter: Missing a required argument: options.description",
        "without name": "THROWS: SSS_MISSING_REQD_ARGUMENT: llm.createToolParameter: Missing a required argument: options.name",
        "without type": "THROWS: SSS_MISSING_REQD_ARGUMENT: llm.createToolParameter: Missing a required argument: options.type"
    },
    "N/llm.createToolResult": {
        "all required options (control)": "accepted, returned a value of type object",
        "without call": "THROWS: SSS_MISSING_REQD_ARGUMENT: llm.createToolResult: Missing a required argument: options.call",
        "without outputs": "THROWS: SSS_MISSING_REQD_ARGUMENT: llm.createToolResult: Missing a required argument: options.outputs"
    },
    "N/machineTranslation.createDocument": {
        "all required options (control)": "accepted, returned a value of type object",
        "without id": "THROWS: SSS_MISSING_REQD_ARGUMENT: machineTranslation.createDocument: Missing a required argument: options.id",
        "without text": "THROWS: SSS_MISSING_REQD_ARGUMENT: machineTranslation.createDocument: Missing a required argument: options.text"
    },
    "N/piremoval.getTaskStatus": {
        "all required options (control)": "THROWS: null: To complete this action the Remove Personal Information feature must be enabled in the account.",
        "without id": "THROWS: WRONG_PARAMETER_TYPE: Wrong parameter type: options.id is expected as number. "
    },
    "N/piremoval.loadTask": {
        "all required options (control)": "THROWS: null: To complete this action the Remove Personal Information feature must be enabled in the account.",
        "without id": "THROWS: WRONG_PARAMETER_TYPE: Wrong parameter type: options.id is expected as number. "
    },
    "N/plugin.findImplementations": {
        "all required options (control)": "accepted, returned a value of type object",
        "without type": "THROWS: TypeError: execute on com.netledger.app.common.scripting.pluggable.PluginModuleApi.findCustomPluginImplementations failed due to: Cannot convert '{}'(language: JavaScript, type: Object) to Java type 'java.lang.String': Invalid or lossy primitive coercion."
    },
    "N/plugin.loadImplementation": {
        "all required options (control)": "THROWS: UNABLE_TO_FIND_IMPLEMENTATION_1_FOR_PLUGIN_2: Unable to find implementation null for plugin customscript_ssv_no_such",
        "without type": "THROWS: TypeError: execute on com.netledger.app.common.scripting.pluggable.PluginModuleApi.getImplementationModuleName failed due to: Cannot convert '{}'(language: JavaScript, type: Object) to Java type 'java.lang.String': Invalid or lossy primitive coercion."
    },
    "N/record.attach": {
        "all required options (control)": "THROWS: SSS_MISSING_REQD_ARGUMENT: nlapiAttachRecord: Missing a required argument: attributes.field",
        "without record": "THROWS: SSS_MISSING_REQD_ARGUMENT: attach: Missing a required argument: record",
        "without to": "THROWS: SSS_MISSING_REQD_ARGUMENT: attach: Missing a required argument: to"
    },
    "N/record.copy": {
        "all required options (control)": "THROWS: RCRD_DSNT_EXIST: That record does not exist.",
        "without id": "THROWS: SSS_MISSING_REQD_ARGUMENT: copy: Missing a required argument: id",
        "without type": "THROWS: SSS_MISSING_REQD_ARGUMENT: copy: Missing a required argument: type"
    },
    "N/record.create": {
        "all required options (control)": "accepted, returned a value of type object",
        "without type": "THROWS: SSS_MISSING_REQD_ARGUMENT: create: Missing a required argument: type"
    },
    "N/record.delete": {
        "all required options (control)": "accepted, returned a value of type number",
        "without id": "THROWS: SSS_MISSING_REQD_ARGUMENT: delete: Missing a required argument: id",
        "without type": "THROWS: SSS_MISSING_REQD_ARGUMENT: delete: Missing a required argument: type"
    },
    "N/record.detach": {
        "all required options (control)": "THROWS: SSS_MISSING_REQD_ARGUMENT: nlapiDetachRecord: Missing a required argument: attributes.field",
        "without from": "THROWS: SSS_MISSING_REQD_ARGUMENT: detach: Missing a required argument: from",
        "without record": "THROWS: SSS_MISSING_REQD_ARGUMENT: detach: Missing a required argument: record"
    },
    "N/record.submitFields": {
        "all required options (control)": "THROWS: RCRD_DSNT_EXIST: That record does not exist.",
        "without id": "THROWS: SSS_MISSING_REQD_ARGUMENT: submitFields: Missing a required argument: id",
        "without type": "THROWS: SSS_MISSING_REQD_ARGUMENT: submitFields: Missing a required argument: type",
        "without values": "THROWS: SSS_MISSING_REQD_ARGUMENT: submitFields: Missing a required argument: values"
    },
    "N/record.transform": {
        "all required options (control)": "THROWS: INVALID_RCRD_TRANSFRM: That type of record transformation is not allowed. Please see the documentation for a list of supported transformation types.",
        "without fromId": "THROWS: SSS_MISSING_REQD_ARGUMENT: transform: Missing a required argument: fromId",
        "without fromType": "THROWS: SSS_MISSING_REQD_ARGUMENT: transform: Missing a required argument: fromType",
        "without toType": "THROWS: SSS_MISSING_REQD_ARGUMENT: transform: Missing a required argument: toType"
    },
    "N/task.checkStatus": {
        "all required options (control)": "THROWS: INVALID_TASK_TYPE: Invalid task type.",
        "without taskId": "THROWS: SSS_MISSING_REQD_ARGUMENT: task.checkStatus: Missing a required argument: options.taskId"
    },
    "N/task.create": {
        "all required options (control)": "accepted, returned a value of type object",
        "without taskType": "THROWS: SSS_MISSING_REQD_ARGUMENT: task.create: Missing a required argument: options.taskType"
    },
    "N/task/accounting/recognition.checkStatus": {
        "all required options (control)": "THROWS: UNEXPECTED_ERROR: An unexpected SuiteScript error has occurred",
        "without taskId": "THROWS: SSS_MISSING_REQD_ARGUMENT: task.checkStatus: Missing a required argument: options.taskId"
    },
    "N/task/accounting/recognition.create": {
        "all required options (control)": "accepted, returned a value of type object",
        "without taskType": "THROWS: SSS_MISSING_REQD_ARGUMENT: task.create: Missing a required argument: options.taskType"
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
        "after": 4990,
        "before": 5000
    },
    "RESTlet host": {
        "after": 4668,
        "before": 4960
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

## Explanation

Each option the type definitions require was left out once, for 48 functions of 17 modules: 81 calls.

| Result                                   | Calls |
| ---------------------------------------- | ----- |
| Refused with `SSS_MISSING_REQD_ARGUMENT` | 69    |
| Refused with another error               | 9     |
| Accepted                                 | 0     |
| Inconclusive                             | 3     |

### Refused with another error

| Function                             | Option left out | Error                  | Control                                        |
| ------------------------------------ | --------------- | ---------------------- | ---------------------------------------------- |
| `cache.getCache`                     | `name`          | `WRONG_PARAMETER_TYPE` | accepted                                       |
| `certificateControl.loadCertificate` | `scriptId`      | `SSS_INVALID_TYPE_ARG` | `INSUFFICIENT_PERMISSION`                      |
| `documentCapture.parseResult`        | `file`          | `SSS_INVALID_TYPE_ARG` | `UNSUPPORTED_FILE_TYPE_1_USE_2`                |
| `file.delete`                        | `id`            | `TypeError`            | accepted                                       |
| `keyControl.loadKey`                 | `scriptId`      | `SSS_INVALID_TYPE_ARG` | `INSUFFICIENT_PERMISSION`                      |
| `piremoval.getTaskStatus`            | `id`            | `WRONG_PARAMETER_TYPE` | `null`                                         |
| `piremoval.loadTask`                 | `id`            | `WRONG_PARAMETER_TYPE` | `null`                                         |
| `plugin.findImplementations`         | `type`          | `TypeError`            | accepted                                       |
| `plugin.loadImplementation`          | `type`          | `TypeError`            | `UNABLE_TO_FIND_IMPLEMENTATION_1_FOR_PLUGIN_2` |

### Refused with `SSS_MISSING_REQD_ARGUMENT`

Each message names the option left out.

| Function                                  | Options, each left out alone        |
| ----------------------------------------- | ----------------------------------- |
| `action.find`                             | `recordType`                        |
| `action.get`                              | `recordType`                        |
| `compress.gunzip`                         | `file`                              |
| `compress.gzip`                           | `file`                              |
| `file.copy`                               | `folder`, `id`                      |
| `file.create`                             | `fileType`, `name`                  |
| `http.delete`                             | `url`                               |
| `http.post`                               | `body`, `url`                       |
| `http.put`                                | `body`, `url`                       |
| `http.request`                            | `method`, `url`                     |
| `https.createSecureString`                | `input`                             |
| `https.delete`                            | `url`                               |
| `https.post`                              | `url`                               |
| `https.put`                               | `url`                               |
| `https.request`                           | `url`                               |
| `https.requestRestlet`                    | `deploymentId`, `scriptId`          |
| `https.requestSuiteTalkRest`              | `url`                               |
| `https/clientCertificate.delete`          | `certId`, `url`                     |
| `https/clientCertificate.get`             | `certId`, `url`                     |
| `https/clientCertificate.post`            | `body`, `certId`, `url`             |
| `https/clientCertificate.put`             | `body`, `certId`, `url`             |
| `https/clientCertificate.request`         | `certId`, `method`, `url`           |
| `llm.createChatMessage`                   | `role`, `text`                      |
| `llm.createDocument`                      | `data`, `id`                        |
| `llm.createTool`                          | `description`, `name`, `parameters` |
| `llm.createToolParameter`                 | `description`, `name`, `type`       |
| `llm.createToolResult`                    | `call`, `outputs`                   |
| `machineTranslation.createDocument`       | `id`, `text`                        |
| `record.attach`                           | `record`, `to`                      |
| `record.copy`                             | `id`, `type`                        |
| `record.create`                           | `type`                              |
| `record.delete`                           | `id`, `type`                        |
| `record.detach`                           | `from`, `record`                    |
| `record.submitFields`                     | `id`, `type`, `values`              |
| `record.transform`                        | `fromId`, `fromType`, `toType`      |
| `task.checkStatus`                        | `taskId`                            |
| `task.create`                             | `taskType`                          |
| `task/accounting/recognition.checkStatus` | `taskId`                            |
| `task/accounting/recognition.create`      | `taskType`                          |

### Inconclusive

In these the control failed with the same error, so they prove nothing about the option:

| Function        | Options left out     | Error, with and without the option                         |
| --------------- | -------------------- | ---------------------------------------------------------- |
| `file.copy`     | `conflictResolution` | `FILE_DOES_NOT_EXIST_OR_YOU_DON_T_HAVE_ACCESS_TO_THE_FILE` |
| `https.put`     | `body`               | `SSS_INVALID_URL`                                          |
| `https.request` | `method`             | `SSS_INVALID_URL`                                          |

So `N/http` and `N/https` differ here: with the same URL, `http.put` without `body` and `http.request` without `method` threw `SSS_MISSING_REQD_ARGUMENT`, and the same calls of `N/https` threw the control's error for the URL. With a URL that can be reached, `https.put` without `body` is not refused either ([https-post-put-no-body](https-post-put-no-body.md), C-064).

### Controls

19 of the 48 controls were accepted, among them `record.delete` and `file.delete` with a made-up id. 28 failed, most because the probe names something made up or gives a URL without a host on purpose; their errors are in the results. Except in the inconclusive calls, the error without the option is another one than the control's. The controls of `record.attach` and `record.detach` threw `SSS_MISSING_REQD_ARGUMENT` too, for `attributes.field`; both records were of the scratch custom record type, and no other type was tried. The type definitions and Oracle's pages for [`record.attach`](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4267284169.html) and [`record.detach`](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4267284360.html) make `attributes` optional (C-072). `https.requestSuiteTalkRest` had no control, since it would call the account; its error names `options.url`.

Not tested here: `https.post` without `body` (see [https-post-put-no-body](https-post-put-no-body.md)), and the functions the script's comment lists as left out.

It ran in a RESTlet, and every case ran. `require-options-missing-writing.expect.json` holds the output of `--param only=all`; a run narrowed to one module or function differs from it.

## Decision

[`requireOptions`](../../rules/requireOptions.md) did not change with this page. It reports all 81 calls: the 78 refused ones are right. Of the three inconclusive ones, `https.put` without `body` is a false report, as far as the call goes ([https-post-put-no-body](https-post-put-no-body.md)), and the other two stay unverified. It does not ask for `attributes`.

The rule's comment and its page still call these functions unverified; they are to be updated with a change to the rule.
