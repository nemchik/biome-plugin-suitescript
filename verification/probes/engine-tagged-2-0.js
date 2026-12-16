/**
 * Which engine runs a module whose API version tag says 2.0 when a 2.1 script (the
 * runner) loads it? If the tag took effect it runs in Rhino; if the 2.1
 * loader wins, every "2.0 side" this batch might read from a 2.0-tagged
 * module is really the 2.1 side (spec #192, user story 41). Written in
 * ECMAScript 5 on purpose: upload validates a 2.0-tagged file with 2.0
 * syntax rules, so ES2015 syntax here (arrow functions, `const`, template
 * literals, a trailing comma in a call) would fail the whole deploy (D-15).
 * Keep every call on one line: the formatter adds a trailing comma to a call
 * it wraps.
 *
 * The engine is told apart as in engine-untagged: `Object.prototype.toSource`
 * (Rhino only, D-08), `Promise` (2.1 only) and `Graal` (GraalJS's global).
 * No rule or contradiction yet: #232 records it.
 *
 * @NApiVersion 2.0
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
