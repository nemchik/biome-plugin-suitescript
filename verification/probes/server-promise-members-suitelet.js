/**
 * The Suitelet half of server-promise-members: which `N/` modules' functions
 * carry a `.promise` member in a 2.1 Suitelet? `noServerPromiseUnsupported`
 * reports `<module>.<function>.promise(...)` in every server script type where
 * the server has no such member, from a list read in a RESTlet
 * (server-promise-members); this runs the same check in a Suitelet, so a
 * script type whose modules differ shows up as a different output.
 *
 * The check is the same code as server-promise-members (see its header for
 * what each output key means and how `TYPINGS` was listed from the type
 * definitions) and as the Scheduled and Map/Reduce script hand checks of
 * #192; keep the copies identical between the `check start` and `check end`
 * comments.
 * The output has the same shape. It calls nothing.
 *
 * A writing probe only because several of these modules are classified as
 * writing (package guide, Modules); it reads property names only.
 *
 * @NApiVersion 2.1
 * @scriptType Suitelet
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
        for (const name of Object.getOwnPropertyNames(level)) names.add(name);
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
            else if (typeof value.promise === "function") withPromise.push(key);
            else without.push(key);
          } catch (e) {
            readErrors[key] = `THROWS: ${e.name}: ${e.message}`;
          }
        }
        const hidden = names.filter((key) => !keys.has(key));
        if (withPromise.length) result.withPromise[name] = withPromise;
        else result.none.push(name);
        if (without.length) result.without[name] = without;
        if (nonFunctions.length) result.nonFunctions[name] = nonFunctions;
        if (hidden.length) result.notEnumerable[name] = hidden;
        if (Object.keys(readErrors).length)
          result.readErrors[name] = readErrors;
      } catch (e) {
        result.failed[name] = `THROWS while listing: ${e.name}: ${e.message}`;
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
    scan("N/datasetLink", (ok, fail) => require(["N/datasetLink"], ok, fail));
    scan("N/documentCapture", (ok, fail) =>
      require(["N/documentCapture"], ok, fail),
    );
    scan("N/email", (ok, fail) => require(["N/email"], ok, fail));
    scan("N/encode", (ok, fail) => require(["N/encode"], ok, fail));
    scan("N/error", (ok, fail) => require(["N/error"], ok, fail));
    scan("N/file", (ok, fail) => require(["N/file"], ok, fail));
    scan("N/format", (ok, fail) => require(["N/format"], ok, fail));
    scan("N/format/i18n", (ok, fail) => require(["N/format/i18n"], ok, fail));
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
    scan("N/suiteAppInfo", (ok, fail) => require(["N/suiteAppInfo"], ok, fail));
    scan("N/task", (ok, fail) => require(["N/task"], ok, fail));
    scan("N/task/accounting/recognition", (ok, fail) =>
      require(["N/task/accounting/recognition"], ok, fail),
    );
    scan("N/task/accountMigration", (ok, fail) =>
      require(["N/task/accountMigration"], ok, fail),
    );
    scan("N/transaction", (ok, fail) => require(["N/transaction"], ok, fail));
    scan("N/translation", (ok, fail) => require(["N/translation"], ok, fail));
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
          else if (kind !== "function") states[fn] = `not a function: ${kind}`;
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
