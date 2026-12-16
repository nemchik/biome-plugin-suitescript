/**
 * Is a 2.1 server script strict without `'use strict'`? Oracle's strict-mode
 * page says an undeclared assignment throws a ReferenceError in 2.1, but its
 * only sample uses the directive (C-030; D-04 in
 * docs/research/suitescript-2-0-vs-2-1.md). Each case is compiled with
 * `new Function`, so the directive is the only difference between a pair,
 * and run once from the probe's own module code for comparison. Names are
 * prefixed `ssvStrict` so a sloppy-mode assignment leaks nothing that matters;
 * each is deleted afterwards. The runs with and without the directive assign
 * different names, so the first cannot hide the second's ReferenceError.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @contradiction C-030
 */
define([], () => ({
  run() {
    const result = {};
    const t = (key, fn) => {
      try {
        result[key] = fn();
      } catch (e) {
        result[key] = `THROWS: ${e.name}: ${e.message}`;
      }
    };
    t("engine", () => ({
      graal: typeof Graal,
      guess:
        typeof Object.prototype.toSource === "function"
          ? "2.0"
          : typeof Promise === "function"
            ? "2.1"
            : "unknown",
      promise: typeof Promise,
      toSource: typeof Object.prototype.toSource,
    }));
    const cases = {
      "arguments.callee": "return typeof arguments.callee",
      "this in a plain call":
        "return (function () { return this === undefined ? 'undefined' : typeof this })()",
      // Each run gets its own global name: a sloppy run's leaked global would
      // make the strict run's assignment succeed (#228).
      "undeclared assignment": (global) => `${global} = 1; return 'assigned'`,
    };
    for (const name of Object.keys(cases)) {
      const body = (global) =>
        typeof cases[name] === "function" ? cases[name](global) : cases[name];
      t(`${name}, no directive`, () => new Function(body("ssvStrictSloppy"))());
      t(`${name}, 'use strict'`, () =>
        new Function(`'use strict'; ${body("ssvStrictStrict")}`)(),
      );
    }
    // The probe's own module code, with no directive in this file.
    t("this in a plain call, this file", () =>
      (function () {
        return this === undefined ? "undefined" : typeof this;
      })(),
    );
    t("undeclared assignment, this file", () => {
      ssvStrictFile = 1;
      return "assigned";
    });
    t("cleanup", () => {
      const global = Function("return this")() || {};
      delete global.ssvStrictSloppy;
      delete global.ssvStrictStrict;
      delete global.ssvStrictFile;
      return "done";
    });
    return result;
  },
}));
