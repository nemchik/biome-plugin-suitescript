import { help, type RuleData, safe } from "../sources.ts";

export default {
  cases: [
    ["exports-untagged-script.js", 1],
    ["noApiCallInDefine-library-swc.js", 0],
    ["noApiCallInDefine-library-guarded.js", 3],
    ["minimal-second-define.js", 1],
    ["noApiCallInDefine-early-return.js", 1],
    ["r-factories.js", 1],
    ["r-module-scope.js", 5],
    ["noApiCallInDefine.js", 3],
    ["noApiCallInDefine-client.js", 1],
    ["noApiCallInDefine-library.js", 0],
    ["noApiCallInDefine-client-library.js", 1],
  ],
  description:
    "No `N/` API call that costs governance units while the `define` callback runs (it fails there: verified for `record.create`, `record.load` and a search's `getRange` in a RESTlet; other calls and script types unverified); call it from an entry point. An uncaught, unconditional one in a server script with `@NScriptType` or in a library is `noApiCallInDefine`'s",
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
  ],
} satisfies RuleData;
