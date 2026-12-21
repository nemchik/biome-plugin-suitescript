import { help, type RuleData, safe } from "../sources.ts";

export default {
  cases: [
    ["exports-untagged-script.js", 0],
    ["noApiCallInDefine-library-swc.js", 1],
    ["noApiCallInDefine-library-swc-exports.js", 1],
    ["noApiCallInDefine-library-guarded.js", 0],
    ["minimal-second-define.js", 0],
    ["noApiCallInDefine-local-log.js", 0],
    ["noApiCallInDefine-log-methods.js", 3],
    ["noApiCallInDefine-early-return.js", 0],
    ["noApiCallInDefine.js", 8],
    ["noApiCallInDefine-global-log.js", 1],
    ["noApiCallInDefine-client.js", 1],
    ["r-module-scope.js", 0],
    ["r-factories.js", 0],
    ["good.js", 0],
    ["noApiCallInDefine-record-type.js", 1],
    ["noApiCallInDefine-record-type-2x.js", 0],
    ["noApiCallInDefine-library.js", 2],
    ["noApiCallInDefine-client-library.js", 1],
    ["noApiCallInDefine-library-2x.js", 1],
    ["noApiCallInDefine-library-mentions-tag.js", 1],
    ["noApiCallInDefine-class-members.js", 0],
    ["noApiCallInDefine-static-members.js", 2],
    ["noApiCallInDefine-getter-before-call.js", 1],
    ["noApiCallInDefine-destructuring-default.js", 0],
  ],
  description:
    "A script with `@NScriptType` (server or client), or a library, makes no call NetSuite refuses while its `define` callback runs (a governed call, `search.create`, `runtime.getCurrentUser()`, `runtime.envType`, `format.format`, `log`, `record.Type` in a 2.1 script or any library), outside `try`, conditions, loops, defaults in destructuring and early returns, and outside functions, constructors, getters, setters and class fields without `static`: NetSuite refuses the record of the script, or of any 2.1 script that lists the library as a dependency. Verified for the calls named and for one governed call from each of seven modules (`record.create`, `search.lookupFields`, `query.runSuiteQL`, `https.get`, `file.load`, `config.load`, `currency.exchangeRate`); every other governed call is reported too, since all seven were refused with the same error whichever module, one mechanism that does not depend on the call (ADR 0016, amendment 2026-12-20). A library loaded only lazily, with `require` inside an entry point, runs these calls fine (ADR 0016): suppress the report with `// biome-ignore lint/plugin: loaded lazily`",
  preset: "minimal",
  sources: [
    safe(),
    help("SuiteScript 2.1 API Governance", "section_157072844224"),
  ],
  splitFrom: "noModuleScopeApiCalls",
  tierZero: [
    "0004-assume-suitescript-2-1-only",
    "0016-minimal-reports-only-verified-unrunnable-files",
  ],
  verifications: [
    "unrunnable-entry-scripts",
    "module-scope-record-calls",
    "module-scope-search-call",
    "module-scope-calls-lazy-library",
  ],
} satisfies RuleData;
