/**
 * Which engine runs a module with no API version tag when a 2.1 script
 * (the runner) loads it? Oracle's JSDoc tags page says the tag is optional on
 * a custom module but can prevent compatibility issues. This file is written
 * in ECMAScript 5 on purpose: no arrow functions, `const`, `let`, template
 * literals or trailing commas in calls, so it uploads whichever version its
 * missing tag is validated as. Keep every call on one line: the formatter
 * adds a trailing comma to a call it wraps.
 *
 * The engine is told apart by Rhino-only and GraalJS-only features, not by a
 * documented API: `Object.prototype.toSource` exists in Rhino (2.0) and not
 * in 2.1 (Oracle's differences page, D-08 in
 * docs/research/suitescript-2-0-vs-2-1.md), `Promise` does not exist in 2.0,
 * and `Graal` is GraalJS's own global. `runtime.getCurrentScript().apiVersion`
 * names the entry script's version (the runner's), not this module's.
 * No rule or contradiction yet: #232 records it for the opt-in
 * API version 2.1 tag rule's docs.
 *
 * @scriptType Restlet
 * @tooling
 */
// biome-ignore-all lint/complexity/useArrowFunction: ECMAScript 5 on purpose (see above).
// biome-ignore-all lint/style/useTemplate: ECMAScript 5 on purpose (see above).
define(["N/runtime"], function (runtime) {
  function describe(read) {
    try {
      return read();
    } catch (e) {
      return "THROWS: " + e.name + ": " + e.message;
    }
  }
  function apiVersion() {
    return String(runtime.getCurrentScript().apiVersion);
  }
  function stackType() {
    return typeof new Error("x").stack;
  }
  return {
    run: function () {
      var toSource = typeof Object.prototype.toSource;
      var promise = typeof Promise;
      var guess = "unknown";
      if (toSource === "function") guess = "2.0";
      else if (promise === "function") guess = "2.1";
      return {
        engine: {
          graal: typeof Graal,
          guess: guess,
          java: typeof Java,
          packages: typeof Packages,
          promise: promise,
          toSource: toSource,
        },
        entryScriptApiVersion: describe(apiVersion),
        stackType: describe(stackType),
      };
    },
  };
});
