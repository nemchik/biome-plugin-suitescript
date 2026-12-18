import { type RuleData, upgrade } from "../sources.ts";

export default {
  cases: [
    ["r-old-api.js", 13],
    ["noUntaggedSuiteScript1.js", 3],
    ["v1-error-guarded.js", 1],
  ],
  description:
    "No `nlapi*`/`nlobj*` or methods only 1.0 objects have (`getFieldValue`, `runSearch`, `setMandatory`, `e.getCode()`)",
  preset: "recommended",
  sources: [
    upgrade(),
    upgrade("upgrade skill object mapping", "references/object-mapping.json"),
  ],
  verifications: ["suitescript-1-methods"],
} satisfies RuleData;
