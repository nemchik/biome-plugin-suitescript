import { type RuleData, safe } from "../sources.ts";

export default {
  cases: [
    ["noRefusedModuleScopeCalls-library.js", 1],
    ["r-module-scope.js", 3],
    ["r-factories.js", 1],
    ["noRefusedModuleScopeCalls.js", 1],
    ["noModuleScopeInit-create-column.js", 2],
    ["noModuleScopeInit-error-create.js", 1],
    ["matrix-reused-names.js", 1],
    ["matrix-reused-names-esm.ts", 0],
    ["matrix-shadowed-names.js", 0],
    ["matrix-shadowed-log.js", 0],
    ["matrix-shadowed-namespace.ts", 0],
    ["matrix-reassigned-names.js", 0],
    ["matrix-namespace-names.ts", 0],
    ["noRefusedModuleScopeCalls-may-not-run.js", 10],
    ["noRefusedModuleScopeCalls-with.cjs", 1],
    ["noRefusedModuleScopeCalls-parameter-cache.js", 9],
    ["noRefusedModuleScopeCalls-parameter-cache-library.js", 0],
    ["noRefusedModuleScopeCalls-parameter-cache-2x.js", 1],
    ["noRefusedModuleScopeCalls-parameter-cache-20.js", 1],
    ["noRefusedModuleScopeCalls-parameter-cache-no-version.js", 1],
    ["noRefusedModuleScopeCalls-parameter-cache-library-2x.js", 0],
    ["noRefusedModuleScopeCalls-parameter-cache-untagged.js", 2],
  ],
  description:
    "No ungoverned `N/` API call while `define` runs: initialize lazily from an entry point",
  details: [
    "`runtime.getCurrentScript()` works there, but the SAFE guide recommends lazy initialization. `search.createColumn()` and `error.create()` are fine there and not reported.",
    "An ungoverned call NetSuite refuses at a server script's record creation (`search.create`, `runtime.getCurrentUser()`, `format.format`, `cache.getCache()`) is `noRefusedModuleScopeCalls`' when it always runs in a script with `@NScriptType` or a library. So is a `runtime.getCurrentScript()` whose `getParameter()` that rule reports, chained or through a `const`.",
  ].join("\n\n"),
  preset: "recommended",
  sources: [safe()],
  verifications: [
    "module-scope-runtime-calls",
    "unrunnable-entry-scripts",
    "module-scope-parameter-and-cache",
    "module-scope-parameter-and-cache-2-0",
  ],
} satisfies RuleData;
