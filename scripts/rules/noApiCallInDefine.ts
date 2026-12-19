import { help, type RuleData, safe } from "../sources.ts";

export default {
  cases: [
    ["noApiCallInDefine.js", 8],
    ["noApiCallInDefine-global-log.js", 1],
    ["noApiCallInDefine-client.js", 0],
    ["r-module-scope.js", 0],
    ["r-factories.js", 0],
    ["good.js", 0],
  ],
  description:
    "A server script with `@NScriptType` makes no call NetSuite refuses while its `define` callback runs (a governed call, `search.create`, `runtime.getCurrentUser()`, `runtime.envType`, `format.format`, `log`), outside `try` and conditions: NetSuite refuses the script record, or the call throws on every run (verified)",
  preset: "minimal",
  sources: [
    safe(),
    help("SuiteScript 2.1 API Governance", "section_157072844224"),
  ],
  verifications: [
    "unrunnable-entry-scripts",
    "module-scope-record-calls",
    "module-scope-search-call",
  ],
} satisfies RuleData;
