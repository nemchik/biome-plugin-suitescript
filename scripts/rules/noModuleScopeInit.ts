import { type RuleData, safe } from "../sources.ts";

export default {
  cases: [
    ["noRefusedModuleScopeCalls-library.js", 1],
    ["r-module-scope.js", 4],
    ["r-factories.js", 2],
    ["noRefusedModuleScopeCalls.js", 2],
  ],
  description:
    "Initialize lazily from an entry point instead of calling an ungoverned `N/` API while the `define` callback runs (`runtime.getCurrentScript()`, `search.createColumn()`; they work, but the SAFE guide recommends lazy initialization). An ungoverned call NetSuite refuses at a server script's record creation (`search.create`, `runtime.getCurrentUser()`, `format.format`) is `noRefusedModuleScopeCalls`' when it always runs in a script with `@NScriptType` or a library",
  preset: "all",
  sources: [safe()],
  verifications: ["module-scope-runtime-calls"],
} satisfies RuleData;
