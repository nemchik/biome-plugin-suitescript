import { type RuleData, upgrade } from "../sources.ts";

export default {
  cases: [
    ["r-old-api.js", 13],
    ["v1-error-guarded.js", 1],
    ["noSuiteScript1Api-global-object.js", 8],
    // Native noUndeclaredVariables reports the bare names.
    ["noSuiteScript1Api-mixed.js", 3],
    ["noSuiteScript1Api-declare.ts", 2],
    ["noSuiteScript1Api-own-function.js", 0],
    ["noUntaggedSuiteScript1-define.js", 0],
    ["noUntaggedSuiteScript1-import.js", 0],
    ["noUntaggedSuiteScript1-tagged.js", 0],
    // noUntaggedSuiteScript1 reports the file.
    ["noUntaggedSuiteScript1.js", 0],
    ["noSuiteScript1Api-untagged-client.js", 0],
    ["noSuiteScript1Api-untagged-window.js", 2],
    ["noSuiteScript1Api-caught.js", 2],
  ],
  description:
    "No SuiteScript 1.0 methods (`getFieldValue`, `e.getCode()`) or `window.nlapi*`",
  details:
    "This rule does not report bare `nlapi*`/`nlobj*` names or untagged 1.0 files. Also turn on Biome's `noUndeclaredVariables` for the names and `noUntaggedSuiteScript1` for the files.",
  preset: "recommended",
  sources: [
    upgrade(),
    upgrade("upgrade skill object mapping", "references/object-mapping.json"),
  ],
  verifications: ["suitescript-1-methods"],
} satisfies RuleData;
