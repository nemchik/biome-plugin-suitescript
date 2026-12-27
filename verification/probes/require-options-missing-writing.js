/**
 * Does a module function called without one of its required options throw (#347)?
 * `requireOptions` reports such a call as an error, on the word of the type
 * definitions. require-options-missing tested `N/format`, `N/render`, `N/url` and a
 * few functions of `N/record` and `N/search`. This is the functions of the modules
 * the runner classes as writing, and the writing functions of `N/record`.
 *
 * For each function: one call with all its required options (the control), then one
 * call per required option with only that one left out. A call that is accepted is as
 * much a result as an error: the rule would then report code that works. A case
 * whose control ends in the same error as the call without the option settles
 * nothing. A result is reported by its type only, never its value.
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
 * @rule requireOptions
 */
define([], () => ({
  run(_params, { scratch }) {
    const BUDGET_MS = 30000;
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

    // Each module is loaded on its own, so one that cannot load loses only its cases.
    const m = {};
    const notLoaded = {};
    result["modules not loaded"] = notLoaded;
    const load = (name, requireIt) => {
      notLoaded[name] = "neither callback ran before require returned";
      try {
        requireIt(
          (module) => {
            m[name] = module;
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
    load("N/action", (ok, no) => require(["N/action"], ok, no));
    load("N/cache", (ok, no) => require(["N/cache"], ok, no));
    load("N/certificateControl", (ok, no) =>
      require(["N/certificateControl"], ok, no),
    );
    load("N/compress", (ok, no) => require(["N/compress"], ok, no));
    load("N/documentCapture", (ok, no) =>
      require(["N/documentCapture"], ok, no),
    );
    load("N/file", (ok, no) => require(["N/file"], ok, no));
    load("N/http", (ok, no) => require(["N/http"], ok, no));
    load("N/https", (ok, no) => require(["N/https"], ok, no));
    load("N/https/clientCertificate", (ok, no) =>
      require(["N/https/clientCertificate"], ok, no),
    );
    load("N/keyControl", (ok, no) => require(["N/keyControl"], ok, no));
    load("N/llm", (ok, no) => require(["N/llm"], ok, no));
    load("N/machineTranslation", (ok, no) =>
      require(["N/machineTranslation"], ok, no),
    );
    load("N/piremoval", (ok, no) => require(["N/piremoval"], ok, no));
    load("N/plugin", (ok, no) => require(["N/plugin"], ok, no));
    load("N/record", (ok, no) => require(["N/record"], ok, no));
    load("N/task", (ok, no) => require(["N/task"], ok, no));
    load("N/task/accounting/recognition", (ok, no) =>
      require(["N/task/accounting/recognition"], ok, no),
    );

    const NO_SUCH_ID = 999999999;
    const type = scratch.recordType;
    const noSuchRecord = () => ({ id: NO_SUCH_ID, type });
    const NO_HOST = "probe";
    const certId = "custcertificate_ssv_no_such";
    const textFile = () =>
      m["N/file"].create({
        contents: "probe",
        fileType: "PLAINTEXT",
        name: `${scratch.prefix}never-saved.txt`,
      });

    // The module, the function, all its required options, and what differs from the
    // usual: `extra` options every call gets, `only` these options left out, or no control.
    const CASES = [
      ["N/action", "find", () => ({ recordType: "salesorder" })],
      [
        "N/action",
        "get",
        () => ({ recordType: "salesorder" }),
        { extra: () => ({ id: "approve" }) },
      ],
      ["N/cache", "getCache", () => ({ name: "ssv_probe" })],
      ["N/certificateControl", "loadCertificate", () => ({ scriptId: certId })],
      [
        "N/compress",
        "gunzip",
        () => ({ file: m["N/compress"].gzip({ file: textFile() }) }),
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
      ["N/https/clientCertificate", "delete", () => ({ certId, url: NO_HOST })],
      ["N/https/clientCertificate", "get", () => ({ certId, url: NO_HOST })],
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
      ["N/keyControl", "loadKey", () => ({ scriptId: "custkey_ssv_no_such" })],
      ["N/llm", "createChatMessage", () => ({ role: "USER", text: "probe" })],
      ["N/llm", "createDocument", () => ({ data: "probe", id: "probe" })],
      [
        "N/llm",
        "createTool",
        () => ({
          description: "probe",
          name: "probe",
          parameters: [
            m["N/llm"].createToolParameter({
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
            m["N/task/accounting/recognition"].TaskType,
          )[0],
        }),
      ],
    ];

    const describe = (value) =>
      value === null || value === undefined
        ? `accepted, returned ${value}`
        : `accepted, returned a value of type ${typeof value}`;
    // NetSuite can add keys to the object it is given (automation.md, lesson 40): pass a copy.
    const call = (module, fn, options) => {
      if (Date.now() - started > BUDGET_MS) return "SKIPPED: out of time";
      try {
        return describe(m[module][fn]({ ...options }));
      } catch (e) {
        return failure(e);
      }
    };
    for (const [module, fn, build, how = {}] of CASES) {
      const out = {};
      result[`${module}.${fn}`] = out;
      if (!m[module]) {
        out.skipped = "the module did not load";
        continue;
      }
      let required;
      let extra;
      try {
        required = build();
        extra = how.extra?.() ?? {};
      } catch (e) {
        out["options not built"] = failure(e);
        continue;
      }
      if (how.control !== false) {
        out["all required options (control)"] = call(module, fn, {
          ...extra,
          ...required,
        });
      }
      for (const option of how.only ?? Object.keys(required)) {
        const { [option]: _left, ...rest } = required;
        out[`without ${option}`] = call(module, fn, { ...extra, ...rest });
      }
    }
    return result;
  },
}));
