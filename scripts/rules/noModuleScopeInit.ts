import { type RuleData, safe } from "../sources.ts";

export default {
  cases: [
    ["noRefusedModuleScopeCalls-library.js", 1],
    ["r-module-scope.js", 3],
    ["r-factories.js", 1],
    ["noRefusedModuleScopeCalls.js", 1],
    ["noModuleScopeInit-create-column.js", 2],
  ],
  description:
    "Initialize lazily from an entry point instead of calling an ungoverned `N/` API while the `define` callback runs (`runtime.getCurrentScript()` works, but the SAFE guide recommends lazy initialization). `search.createColumn()` is fine there. An ungoverned call NetSuite refuses at a server script's record creation (`search.create`, `runtime.getCurrentUser()`, `format.format`) is `noRefusedModuleScopeCalls`' when it always runs in a script with `@NScriptType` or a library",
  preset: "recommended",
  sources: [safe()],
  verifications: ["module-scope-runtime-calls", "unrunnable-entry-scripts"],
} satisfies RuleData;
