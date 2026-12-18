import { help, type RuleData, safe } from "../sources.ts";

export default {
  cases: [
    ["r-factories.js", 1],
    ["r-module-scope.js", 5],
  ],
  description:
    "No `N/` API call that costs governance units while the `define` callback runs (it fails there: verified for `record.create`, `record.load` and a search's `getRange` in a RESTlet; other calls and script types unverified); call it from an entry point",
  preset: "recommended",
  sources: [
    safe(),
    help("SuiteScript 2.1 API Governance", "section_157072844224"),
  ],
  verifications: [
    "module-scope-record-calls",
    "module-scope-search-call",
    "module-scope-runtime-calls",
  ],
} satisfies RuleData;
