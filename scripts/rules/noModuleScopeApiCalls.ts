import { help, type RuleData, safe } from "../sources.ts";

export default {
  cases: [
    ["esm-good.ts", 0],
    ["esm-local-log.js", 0],
    ["esm-shadowed-import.ts", 0],
    ["esm-static-block.ts", 0],
    ["esm-tagged-default-call.js", 0],
    ["esm-tagged-exports-run.ts", 0],
    ["esm-tagged-guarded.ts", 2],
    ["esm-tagged-named-call.ts", 0],
    ["esm-tagged-namespace-call.ts", 0],
    ["esm-tagged-refused-uses.ts", 0],
    ["esm-untagged-implied-script.js", 1],
    ["esm-untagged-library-call.ts", 0],
    ["exports-untagged-script.js", 1],
    ["noRefusedModuleScopeCalls-library-swc.js", 0],
    ["noRefusedModuleScopeCalls-library-guarded.js", 3],
    ["minimal-second-define.js", 1],
    ["noRefusedModuleScopeCalls-early-return.js", 1],
    ["r-factories.js", 1],
    ["r-module-scope.js", 5],
    ["noRefusedModuleScopeCalls.js", 3],
    ["noRefusedModuleScopeCalls-client.js", 0],
    ["noRefusedModuleScopeCalls-library.js", 0],
    ["noRefusedModuleScopeCalls-client-library.js", 0],
    ["noRefusedModuleScopeCalls-destructuring-default.js", 1],
  ],
  description:
    "No `N/` API call that costs governance units while `define` runs: it fails there, so call it from an entry point",
  details: [
    "Verified for `record.create`, `record.load` and a search's `getRange` in a RESTlet, and for seven governed calls from seven modules at a Suitelet's script record creation (`record.create` also at a client script's and, from a library, a scheduled script's). Other calls and script types are unverified.",
    "An uncaught, unconditional one in a script with `@NScriptType` or in a library is `noRefusedModuleScopeCalls`'.",
  ].join("\n\n"),
  preset: "recommended",
  sources: [
    safe(),
    help("SuiteScript 2.1 API Governance", "section_157072844224"),
  ],
  verifications: [
    "module-scope-record-calls",
    "module-scope-search-call",
    "module-scope-runtime-calls",
    "module-scope-calls-lazy-library",
    "unrunnable-entry-scripts",
  ],
} satisfies RuleData;
