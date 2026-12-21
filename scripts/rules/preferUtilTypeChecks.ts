import { opinion, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["r-util-prefer.js", 12],
    ["r-util-library.js", 0],
    // A tagged ES module with no N/ import is SuiteScript.
    ["matrix-tagged-es-module-scope.js", 1],
  ],
  description:
    "Use `util.isArray`/`isString`/`isNumber`/`isBoolean`/`isFunction`/`isAsyncFunction`/`isDate`/`isRegExp` instead of the native patterns (`Array.isArray`, `typeof`, `instanceof`, `Object.prototype.toString.call`); `typeof` differs only for boxed values",
  preset: "all",
  sources: [opinion("house preference")],
  verifications: ["util-type-checks", "util-isobject"],
} satisfies RuleData;
