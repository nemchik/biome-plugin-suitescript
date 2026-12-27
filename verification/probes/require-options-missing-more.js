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
      "N/ui/serverWidget": (ok, no) => require(["N/ui/serverWidget"], ok, no),
      "N/xml": (ok, no) => require(["N/xml"], ok, no),
    };
    const use = (name) => {
      if (!(name in loaded) && !(name in notLoaded)) load(name, LOADERS[name]);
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
      ["N/currency", "exchangeRate", () => ({ source: "USD", target: "EUR" })],
      [
        "N/encode",
        "convert",
        () => ({
          inputEncoding: "UTF_8",
          outputEncoding: "BASE_64",
          string: "probe",
        }),
      ],
      ["N/error", "create", () => ({ message: "probe", name: "SSV_PROBE" })],
      ["N/format/i18n", "getCurrencyFormatter", () => ({ currency: "USD" })],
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
      ["N/query", "createRelativeDate", () => ({ dateId: "dago", value: 1 })],
      ["N/query", "delete", () => ({ id: "custworkbook_ssv_no_such" })],
      [
        "N/query",
        "listTables",
        () => ({ workbookId: "custworkbook_ssv_no_such" }),
      ],
      ["N/query", "load", () => ({ id: "custworkbook_ssv_no_such" })],
      ["N/query", "runSuiteQL", () => ({ query: "SELECT 1 FROM DUAL" })],
      ["N/query", "runSuiteQLPaged", () => ({ query: "SELECT 1 FROM DUAL" })],
      ["N/runtime", "isFeatureInEffect", () => ({ feature: "SUBSIDIARIES" })],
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
      ["N/suiteAppInfo", "isBundleInstalled", () => ({ bundleId: NO_SUCH_ID })],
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
        () => ({ collection: "custcollection_ssv_no_such", key: "PROBE" }),
      ],
      [
        "N/translation",
        "load",
        () => ({
          collections: [
            { alias: "probe", collection: "custcollection_ssv_no_such" },
          ],
        }),
      ],
      [
        "N/translation",
        "selectLocale",
        () => ({ handle: {}, locale: "en_US" }),
      ],
      ["N/ui/serverWidget", "createAssistant", () => ({ title: "probe" })],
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
