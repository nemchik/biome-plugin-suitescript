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
      "N/documentCapture": (ok, no) => require(["N/documentCapture"], ok, no),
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
      if (!(name in loaded) && !(name in notLoaded)) load(name, LOADERS[name]);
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
      ["N/certificateControl", "loadCertificate", () => ({ scriptId: certId })],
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
      if (outcome === control) why = "the control fails with the same error";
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
