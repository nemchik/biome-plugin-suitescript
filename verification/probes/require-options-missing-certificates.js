/**
 * Does a module function called without one of its required options throw (#347)?
 * `requireOptions` reports such a call as an error, on the word of the type
 * definitions. require-options-missing tested `N/format`, `N/render`, `N/url` and a
 * few functions of `N/record` and `N/search`. This is `N/crypto/certificate`, on its
 * own because it needs a permission: without one, a call that names a certificate
 * ends in a permission error (crypto-hmac-algorithms), which could hide the answer.
 *
 * For each function: one call with all its required options (the control), then one
 * call per required option with only that one left out. A call that is accepted is as
 * much a result as an error: the rule would then report code that works. A case
 * whose control ends in the same error as the call without the option settles
 * nothing. A result is reported by its type only, never its value.
 *
 * The certificate does not exist, so nothing is signed, and the controls of
 * `createSigner`, `createVerifier` and `signXml` should fail on it.
 *
 * `LIST_CERTIFICATES` VIEW is the set of certificate-signing, so no new execution
 * role.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @permission LIST_CERTIFICATES VIEW
 * @rule requireOptions
 */
define([], () => ({
  run() {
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
    load("N/crypto/certificate", (ok, no) =>
      require(["N/crypto/certificate"], ok, no),
    );

    const certId = "custcertificate_ssv_no_such";
    const xmlString = "<probe><body>probe</body></probe>";

    // The module, the function, all its required options, and what differs from the
    // usual: `extra` options every call gets, `only` these options left out, or no control.
    const CASES = [
      [
        "N/crypto/certificate",
        "createSigner",
        () => ({ algorithm: "SHA256", certId }),
      ],
      [
        "N/crypto/certificate",
        "createVerifier",
        () => ({ algorithm: "SHA256", certId }),
      ],
      [
        "N/crypto/certificate",
        "signXml",
        () => ({ algorithm: "SHA256", certId, rootTag: "probe", xmlString }),
      ],
      [
        "N/crypto/certificate",
        "verifyXmlSignature",
        () => ({ rootTag: "probe", signedXml: xmlString }),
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
